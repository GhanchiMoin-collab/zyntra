// Two fake accounts (alice, bob) call the real API code against a fake database.
// Nothing live is touched. Run: node --test tests/api-access.test.mjs
import test from "node:test"; import assert from "node:assert"; import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "zy-"));
fs.cpSync(fileURLToPath(new URL("../api", import.meta.url)), path.join(tmp, "api"), { recursive: true });
fs.writeFileSync(path.join(tmp, "package.json"), '{"type":"module"}');
fs.writeFileSync(path.join(tmp, "api/_lib/firebaseAdmin.js"), `
export const getAdminAuth = () => ({ verifyIdToken: async (t) => { if (t !== "alice" && t !== "bob") throw new Error("bad"); return { uid: t }; }, getUserByEmail: async (e) => ({ uid: e.split("@")[0] }) });
export const getAdminDb = () => globalThis.fakeDb;
export const increment = (n) => n;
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
