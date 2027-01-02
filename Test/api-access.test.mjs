// Two fake accounts (alice, bob) call the real API code against a fake database.
// Nothing live is touched. Run: node --test tests/api-access.test.mjs
import test from "node:test"; import assert from "node:assert"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zy-"));
fs.cpSync(fileURLToPath(new URL("../api", import.meta.url)), path.join(tmp, "api"), { recursive: true });
fs.writeFileSync(path.join(tmp, "package.json"), '{"type":"module"}');
fs.writeFileSync(path.join(tmp, "api/_lib/firebaseAdmin.js"), `
export const getAdminAuth = () => ({ verifyIdToken: async (t) => { if (t !== "alice" && t !== "bob") throw new Error("bad"); return { uid: t }; }, getUser: async (uid) => { if (uid !== "alice" && uid !== "bob") throw Object.assign(new Error("no"), { code: "auth/user-not-found" }); return { uid }; }, getUserByEmail: async (e) => ({ uid: e.split("@")[0] }) });
export const getAdminDb = () => globalThis.fakeDb;
export const increment = (n) => n;
export const arrayRemove = (n) => n;
export const getAdminBucket = () => null;
`);
const data = new Map();
const docRef = (key) => ({
  id: key.split("/")[1],
  get: async () => ({ exists: data.has(key), data: () => data.get(key), id: key.split("/")[1] }),
  set: async (v) => data.set(key, { ...data.get(key), ...v }),
  update: async (v) => data.set(key, { ...data.get(key), ...v }),
  delete: async () => data.delete(key),
});
globalThis.fakeDb = { collection: (c) => ({
  doc: (id) => docRef(`${c}/${id}`),
  where: (f, _op, val) => { const q = { limit: () => q, get: async () => { const docs = [...data].filter(([k, v]) => k.startsWith(c + "/") && v[f] === val).map(([k, v]) => ({ id: k.split("/")[1], data: () => v })); return { docs, forEach: (fn) => docs.forEach(fn) }; } }; return q; },
}) };

const load = async (name) => (await import(pathToFileURL(path.join(tmp, "api", name)).href)).default;
const [shareChat, publish, shareProject] = await Promise.all(["share-chat.js", "publish.js", "share-project.js"].map(load));
async function call(handler, { method = "POST", as, body = {}, query = {} }) {
  const res = { code: 200, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, send(b) { this.body = b; return this; }, end() { return this; } };
  await handler({ method, body, query, headers: as ? { authorization: `Bearer ${as}` } : {}, socket: {} }, res);
  return res;
}

test("bob cannot delete or list alice's shared chat", async () => {
  data.set("sharedChats/a1", { uid: "alice", title: "private" });
  assert.equal((await call(shareChat, { method: "DELETE", as: "bob", query: { id: "a1" } })).code, 403);
  assert.deepEqual((await call(shareChat, { method: "GET", as: "bob", query: { mine: "1" } })).body.items, []);
  assert.equal((await call(shareChat, { method: "DELETE", query: { id: "a1" } })).code, 401);
  assert.ok(data.has("sharedChats/a1"));
});
test("bob cannot change or delete alice's published creation", async () => {
  data.set("publishedSites/g1", { uid: "alice", kind: "game", title: "mine" });
  for (const action of ["delete", "set-listed", "update-details"]) assert.equal((await call(publish, { as: "bob", body: { action, slug: "g1" } })).code, 403);
  const over = await call(publish, { as: "bob", body: { action: "publish", existingSlug: "g1", html: "<p>x</p>", safeConfirmed: true, title: "taken" } });
  assert.ok(over.code >= 400, `overwrite returned ${over.code}`);
  assert.equal(data.get("publishedSites/g1").title, "mine");
});
test("game saves are separate for each account", async () => {
  await call(publish, { as: "alice", body: { action: "save", slug: "g1", store: "alice-progress" } });
  assert.equal((await call(publish, { as: "bob", body: { action: "load", slug: "g1" } })).body.store, "");
});
test("only the owner can invite to a project", async () => {
  data.set("projects/p1", { ownerId: "alice", members: ["alice"], name: "P" });
  assert.equal((await call(shareProject, { as: "bob", body: { projectId: "p1", email: "bob@x.com" } })).code, 403);
  data.get("projects/p1").members.push("bob");
  assert.equal((await call(shareProject, { as: "bob", body: { projectId: "p1", email: "eve@x.com" } })).code, 403);
});

test("a connect link only works in the browser that started it", async () => {
  process.env.OAUTH_STATE_SECRET = "test-secret";
  globalThis.saved = [];
  fs.writeFileSync(path.join(tmp, "api/_lib/oauthProviders.js"), `
import { signState } from "./oauthState.js";
export const PROVIDERS = { google: { getConsentUrl: (uid) => "https://x.test/auth?state=" + signState("google", uid), handleCallback: async (code, req, uid) => globalThis.saved.push(uid) } };
`);
  const manage = await load("auth/oauth-manage.js"), callback = await load("auth/oauth-callback.js");
  const run = async (handler, req) => {
    const res = { headers: {}, code: 200, body: null, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; }, redirect(c, url) { this.code = c; this.url = url; return this; } };
    await handler(req, res); return res;
  };
  const start = await run(manage, { method: "GET", query: { action: "start", provider: "google" }, headers: { authorization: "Bearer bob" } });
  const state = new URL(start.body.url).searchParams.get("state");
  const cookie = start.headers["Set-Cookie"].split(";")[0];
  // victim opens bob's link: no cookie, so nothing is saved
  const victim = await run(callback, { query: { code: "c", state }, headers: { host: "z.test" } });
  assert.match(victim.url, /google_error=/); assert.deepEqual(globalThis.saved, []);
  const own = await run(callback, { query: { code: "c", state }, headers: { host: "z.test", cookie } });
  assert.match(own.url, /google_connected=1/); assert.deepEqual(globalThis.saved, ["bob"]);
});

test("own-key usage is counted per account", async () => {
  process.env.API_KEY_SECRET = "test-secret";
  globalThis.fakeDb.runTransaction = async (fn) => fn({ get: (ref) => ref.get(), update: (ref, v) => ref.update(v) });
  const keys = await import(pathToFileURL(path.join(tmp, "api/_lib/groqKey.js")).href);
  data.set("userApiKeys/alice", { enc: keys.seal("gsk_alice", "alice"), last4: "lice", enabled: true });
  const handler = keys.withUserKey(async (req, res) => { assert.equal(keys.groqKey(), "gsk_alice"); return res.status(req.query.fail ? 502 : 200).json({}); });
  for (const query of [{}, {}, { fail: 1 }]) await call(handler_(handler), { query });
  const status = async (as) => (await call(keys.manageKey, { as, body: { groqKey: { op: "status" } } })).body;
  assert.deepEqual((await status("alice")).usage, { ok: 2, fail: 1, byFeature: { chat: 3 } });
  assert.deepEqual((await status("bob")).usage, { ok: 0, fail: 0, byFeature: {} });
});
// adds the sign-in token and address the real request would carry
function handler_(wrapped) {
  return (req, res) => { res.statusCode = 200; const status = res.status; res.status = function (c) { this.statusCode = c; return status.call(this, c); }; req.headers["x-zyntra-token"] = "alice"; req.url = "/api/chat"; return wrapped(req, res); };
}

test("each company's key goes only to that company", async () => {
  const keys = await import(pathToFileURL(path.join(tmp, "api/_lib/groqKey.js")).href);
  process.env.GROQ_API_KEY = "shared-groq-key";
  const realFetch = globalThis.fetch, sent = [];
  globalThis.fetch = async (url, init = {}) => {
    sent.push({ url, auth: init.headers?.Authorization || init.headers?.["x-api-key"], body: init.body && JSON.parse(init.body) });
    return new Response(JSON.stringify({ data: [{ id: "gpt-9-mini" }, { id: "models/gemini-9-flash" }, { id: "claude-sonnet-9" }, { id: "openrouter/auto" }, { id: "mistral-small-latest" }, { id: "deepseek-chat" }, { id: "grok-9" }] }), { status: 200 });
  };
  try {
    for (const id of Object.keys(keys.PROVIDERS).filter((p) => p !== "groq")) {
      data.delete("userApiKeys/alice"); sent.length = 0;
      const own = `own-key-for-${id}-123456`;
      const saved = await call(keys.manageKey, { as: "alice", body: { groqKey: { op: "save", provider: id, key: own, adult: true } } });
      assert.equal(saved.code, 200, `${id}: ${saved.body.error}`);
      assert.ok(!JSON.stringify(saved.body).includes(own) && !JSON.stringify(data.get("userApiKeys/alice")).includes(own), "key must not be returned or stored readable");
      const chat = keys.withUserKey(async (req, res) => {
        assert.equal(keys.groqKey(), "shared-groq-key"); // voice and other Groq calls keep Zyntra's key
        await keys.aiFetch("https://api.groq.com/openai/v1/chat/completions", { headers: {}, body: JSON.stringify({ model: "openai/gpt-oss-20b", temperature: 0.7, reasoning_format: "hidden", max_tokens: 12, messages: [{ role: "user", content: "hi" }] }) });
        return res.status(200).json({});
      });
      await call(handler_(chat), {});
      for (const r of sent) { assert.ok(r.url.startsWith(keys.PROVIDERS[id].base), r.url); assert.ok(r.auth.endsWith(own)); }
      assert.equal(sent.at(-1).body.model, saved.body.providers[id].model);
      assert.equal(sent.at(-1).body.reasoning_format, undefined);
    }
    // an old single Groq save still works
    data.set("userApiKeys/alice", { enc: keys.seal("gsk_old", "alice"), last4: "_old", enabled: true });
    const status = await call(keys.manageKey, { as: "alice", body: { groqKey: { op: "status" } } });
    assert.deepEqual([status.body.provider, status.body.enabled, status.body.last4], ["groq", true, "_old"]);
  } finally { globalThis.fetch = realFetch; }
});

test("the payment webhook gives the plan once, and only for a real signed payment", async () => {
  const { createHmac } = await import("node:crypto");
  process.env.RAZORPAY_WEBHOOK_SECRET = "hook-secret"; process.env.RAZORPAY_KEY_ID = "id"; process.env.RAZORPAY_KEY_SECRET = "k";
  globalThis.fakeDb.runTransaction = async (fn) => fn({ get: (ref) => ref.get(), set: (ref, v) => ref.set(v), create: (ref, v) => ref.set(v), update: (ref, v) => ref.update(v) });
  const payment = await load("payment.js");
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(JSON.stringify(url.includes("/payments/")
    ? { id: "pay_1", order_id: "order_1", status: "captured", amount: 19900, currency: "INR" }
    : { id: "order_1", amount: 19900, currency: "INR", notes: { uid: "alice", plan: "pro" } }));
  const send = async (secret) => {
    const raw = Buffer.from(JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: "pay_1" } } } }));
    const res = { code: 200, body: null, setHeader() {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, end() { return this; } };
    await payment({ method: "POST", query: { action: "webhook" }, headers: { "x-razorpay-signature": createHmac("sha256", secret).update(raw).digest("hex") }, async *[Symbol.asyncIterator]() { yield raw; } }, res);
    return res;
  };
  try {
    assert.equal((await send("wrong")).code, 400);
    assert.ok(!data.has("billing/alice"));
    assert.equal((await send("hook-secret")).body.alreadyApplied, false);
    assert.equal(data.get("billing/alice").plan, "pro");
    const until = data.get("billing/alice").planExpiresAt;
    assert.equal((await send("hook-secret")).body.alreadyApplied, true);
    assert.equal(data.get("billing/alice").planExpiresAt, until);
  } finally { globalThis.fetch = realFetch; }
});

test("connected-app tokens are stored encrypted and old ones are upgraded", async () => {
  process.env.API_KEY_SECRET = "test-secret";
  const { protect, reveal } = await import(pathToFileURL(path.join(tmp, "api/_lib/tokenBox.js")).href);
  let stored = protect("alice", { access_token: "secret-a", refresh_token: null, team: "T" });
  const snap = () => ({ data: () => stored, ref: { update: async (v) => { stored = { ...stored, ...v }; } } });
  assert.ok(!JSON.stringify(stored).includes("secret-a"));
  assert.deepEqual(await reveal("alice", snap()), { access_token: "secret-a", refresh_token: null, team: "T" });
  assert.equal(await reveal("bob", snap()), null);
  stored = { access_token: "old-plain", refresh_token: "old-refresh" };
  assert.equal((await reveal("alice", snap())).access_token, "old-plain");
  assert.ok(!JSON.stringify(stored).includes("old-"));
  assert.equal((await reveal("alice", snap())).refresh_token, "old-refresh");
});

test("error reports are scrubbed, counted and owner-only", async () => {
  process.env.ADMIN_UID = "alice";
  const payment = await load("payment.js");
  globalThis.fakeDb.runTransaction = async (fn) => fn({ get: (ref) => ref.get(), set: (ref, v) => ref.set(v) });
  const body = { message: "boom for me@x.com with gsk_abcdefghijklmnop at /p?token=1", where: "/script.js:5", page: "/chat" };
  for (let i = 0; i < 2; i++) await call((req, res) => payment({ ...req, headers: { "user-agent": "UA" } }, res), { query: { action: "log-error" }, body });
  const [row] = [...data].filter(([k]) => k.startsWith("errorLog/")).map(([, v]) => v);
  assert.equal(row.count, 2);
  assert.ok(!/me@x|gsk_|token=1/.test(row.message), row.message);
  assert.equal((await call(payment, { as: "bob", query: { action: "errors" } })).code, 403);
});
import "./support.test.mjs"; // Phase 6
