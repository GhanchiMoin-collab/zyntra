// ZYNTRA API SYSTEM: a signed-in person can use their own Groq key. Never falls back to the shared key.
import crypto from "crypto";
import { AsyncLocalStorage } from "async_hooks";
import { getAdminAuth, getAdminDb } from "./firebaseAdmin.js";
const store = new AsyncLocalStorage();
export const groqKey = () => {
  const own = store.getStore();
  if (own?.provider !== "groq") return process.env.GROQ_API_KEY; // another company's key must never go to Groq
  own.used = true;
  return own.key;
};

// START: Phase 3 multi-provider
// All of these accept the same chat request shape. Only these fixed addresses
// are ever called: a person cannot type their own.
export const PROVIDERS = {
  groq: { name: "Groq", base: "https://api.groq.com/openai/v1" },
  openai: { name: "OpenAI", base: "https://api.openai.com/v1", prefer: /^gpt-[\d.]+-mini$/ },
  gemini: { name: "Google Gemini", base: "https://generativelanguage.googleapis.com/v1beta/openai", prefer: /^gemini-[\d.]+-flash$/ },
  anthropic: { name: "Anthropic Claude", base: "https://api.anthropic.com/v1", prefer: /sonnet/ },
  openrouter: { name: "OpenRouter", base: "https://openrouter.ai/api/v1", prefer: /^openrouter\/auto$/ },
  mistral: { name: "Mistral", base: "https://api.mistral.ai/v1", prefer: /^mistral-small-latest$/ },
  deepseek: { name: "DeepSeek", base: "https://api.deepseek.com", prefer: /chat|flash/ },
  xai: { name: "xAI Grok", base: "https://api.x.ai/v1", prefer: /^grok/ }
};

// Used in place of fetch for chat. Groq (ours or theirs) passes through untouched.
export async function aiFetch(url, init) {
  const own = store.getStore();
  if (!own || own.provider === "groq") return fetch(url, init);
  const asked = JSON.parse(init.body);
  // Groq's own search model does not exist elsewhere; chat.js then uses its normal search.
  if (asked.model === "groq/compound") return new Response(JSON.stringify({ error: { message: "Not available with this provider." } }), { status: 404 });
  own.used = true;
  const body = { model: own.model, messages: asked.messages.map(({ reasoning, reasoning_content, ...m }) => m) };
  if (asked.stream) body.stream = true;
  if (asked.tools?.length) { body.tools = asked.tools; body.tool_choice = asked.tool_choice; }
  // Thinking models spend tokens before answering, so very small limits give empty replies.
  if (asked.max_tokens) body[own.provider === "openai" ? "max_completion_tokens" : "max_tokens"] = Math.max(asked.max_tokens, 1024);
  return fetch(`${PROVIDERS[own.provider].base}/chat/completions`, { method: "POST", headers: { Authorization: `Bearer ${own.key}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: init.signal });
}

// Older saves held one Groq key at the top of the document.
function readDoc(data) {
  if (!data) return { providers: {}, active: "groq" };
  const providers = data.providers || (data.enc ? { groq: { enc: data.enc, last4: data.last4 } } : {});
  return { providers, active: data.active || "groq" };
}

async function listModels(id, key) {
  const headers = id === "anthropic" ? { "x-api-key": key, "anthropic-version": "2023-06-01" } : { Authorization: `Bearer ${key}` };
  const res = await fetch(`${PROVIDERS[id].base}/models${id === "anthropic" ? "?limit=100" : ""}`, { headers, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(res.status === 401 || res.status === 403 || res.status === 400 ? `${PROVIDERS[id].name} rejected this key.` : "Could not check the key. Try again.");
  const json = await res.json();
  return (json.data || []).map((m) => String(m.id).replace(/^models\//, "")).filter((m) => !/embed|tts|whisper|audio|image|moderation|realtime|transcri|guard/i.test(m));
}

const pickModel = (id, models) => {
  const newest = [...models].sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
  return newest.find((m) => PROVIDERS[id].prefer.test(m)) || (id === "openrouter" ? "openrouter/auto" : newest[0]);
};

// One tiny real request proves the key, the model and the account's credit.
async function tryModel(id, key, model) {
  const res = await fetch(`${PROVIDERS[id].base}/chat/completions`, { method: "POST", signal: AbortSignal.timeout(25000), headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: "Say OK" }], [id === "openai" ? "max_completion_tokens" : "max_tokens"]: 64 }) });
  if (res.ok) return null;
  const name = PROVIDERS[id].name;
  if (res.status === 401 || res.status === 403) return `${name} rejected this key.`;
  if (res.status === 402 || res.status === 429) return `${name} says this account has no credit or has hit its limit.`;
  return `${model} did not work with this key. Choose another model and save again.`;
}
// END: Phase 3 multi-provider
const secret = () => crypto.createHash("sha256").update(process.env.API_KEY_SECRET).digest();
export function seal(text, uid) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", secret(), iv); c.setAAD(Buffer.from(uid));
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}
export function open(sealed, uid) {
  const [iv, tag, data] = sealed.split(".").map((s) => Buffer.from(s, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", secret(), iv); d.setAAD(Buffer.from(uid)); d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
}
const docFor = (uid) => getAdminDb().collection("userApiKeys").doc(uid);

// START: Phase 3 usage tracking
// Counts requests made with a person's own key: no prompts, replies or tokens.
const DAYS = 30;
const cutoff = () => new Date(Date.now() - DAYS * 86400000).toISOString().slice(0, 10);
async function recordUsage(uid, feature, ok) {
  try {
    const ref = docFor(uid), day = new Date().toISOString().slice(0, 10);
    await getAdminDb().runTransaction(async (tx) => {
      const data = (await tx.get(ref)).data();
      if (!data) return;
      const usage = Object.fromEntries(Object.entries(data.usage || {}).filter(([d]) => d > cutoff()));
      const row = { ...(usage[day]?.[feature] || { ok: 0, fail: 0 }) };
      row[ok ? "ok" : "fail"] += 1;
      usage[day] = { ...usage[day], [feature]: row };
      tx.update(ref, { usage });
    });
  } catch (error) { console.error("usage tracking failed:", error.message); }
}
export function summarise(usage = {}) {
  const total = { ok: 0, fail: 0, byFeature: {} };
  for (const [day, features] of Object.entries(usage)) {
    if (day <= cutoff()) continue;
    for (const [name, row] of Object.entries(features)) {
      total.ok += row.ok; total.fail += row.fail;
      total.byFeature[name] = (total.byFeature[name] || 0) + row.ok + row.fail;
    }
  }
  return total;
}
// END: Phase 3 usage tracking

export function withUserKey(handler) {
  return async (req, res) => {
    const token = req.headers?.["x-zyntra-token"];
    if (!token || !process.env.API_KEY_SECRET) return handler(req, res);
    let key = null, owner = null, provider = "groq", model = null;
    try {
      const { uid } = await getAdminAuth().verifyIdToken(token);
      const data = (await docFor(uid).get()).data();
      const saved = readDoc(data), entry = saved.providers[saved.active];
      if (data?.enabled && entry) { key = open(entry.enc, uid); owner = uid; provider = saved.active; model = entry.model; }
    } catch { return res.status(401).json({ error: "Could not check your API settings. Sign in again and retry." }); }
    if (!key) return handler(req, res);
    const json = res.json.bind(res);
    res.json = (body) => json(res.statusCode >= 400 && body?.error ? { ...body, error: `Your own ${PROVIDERS[provider].name} key could not complete this (check the key, model or limit in Settings → API System).` } : body);
    // START: Phase 3 usage tracking
    const context = { key, provider, model, used: false };
    const feature = ["chat", "speak", "transcribe"].find((f) => String(req.url || "").split("?")[0].endsWith("/" + f)) || "other";
    let threw = true;
    try {
      const result = await store.run(context, () => handler(req, res));
      threw = false;
      return result;
    } finally {
      if (context.used) await recordUsage(owner, feature, !threw && !(res.statusCode >= 400));
    }
    // END: Phase 3 usage tracking
  };
}

export async function manageKey(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.API_KEY_SECRET) return res.status(503).json({ error: "Personal keys are not set up yet." });
  let uid;
  try { uid = (await getAdminAuth().verifyIdToken(String(req.headers.authorization || "").replace("Bearer ", ""))).uid; }
  catch { return res.status(401).json({ error: "Please sign in first." }); }
  const { op, key, adult, enabled, model } = req.body.groqKey;
  try {
    const ref = docFor(uid);
    const existing = (await ref.get()).data();
    const doc = readDoc(existing);
    const id = Object.hasOwn(PROVIDERS, req.body.groqKey.provider) ? req.body.groqKey.provider : doc.active;
    let models = [];
    // Written whole (not merged) so a removed provider's key really is deleted.
    const write = (providers, active, on) => ref.set({ providers, active, enabled: on, usage: existing?.usage || {} });
    if (op === "save") {
      if (adult !== true) return res.status(400).json({ error: "Only people 18 or older can add a key." });
      const clean = typeof key === "string" ? key.trim() : "";
      if (!/^[\x21-\x7e]{16,300}$/.test(clean)) return res.status(400).json({ error: "That does not look like an API key." });
      try { models = await listModels(id, clean); } catch (error) { return res.status(400).json({ error: error.message }); }
      let chosen = null;
      if (id !== "groq") {
        chosen = typeof model === "string" && models.includes(model) ? model : pickModel(id, models);
        const problem = chosen ? await tryModel(id, clean, chosen) : "No chat model was found for this key.";
        if (problem) return res.status(400).json({ error: problem, models: models.slice(0, 400) });
      }
      await write({ ...doc.providers, [id]: { enc: seal(clean, uid), last4: clean.slice(-4), ...(chosen ? { model: chosen } : {}) } }, id, true);
    } else if (op === "mode" || op === "select") {
      if (!doc.providers[id]) { if (op === "mode") return res.status(400).json({ error: "Add a key first." }); }
      else await write(doc.providers, id, op === "mode" ? enabled === true : existing.enabled === true);
    } else if (op === "model" || op === "models") {
      const entry = doc.providers[id];
      if (!entry || id === "groq") return res.status(400).json({ error: "Add a key first." });
      const saved = open(entry.enc, uid);
      models = await listModels(id, saved);
      if (op === "model") {
        if (!models.includes(model)) return res.status(400).json({ error: "That model is not available for this key." });
        const problem = await tryModel(id, saved, model);
        if (problem) return res.status(400).json({ error: problem });
        await write({ ...doc.providers, [id]: { ...entry, model } }, doc.active, existing.enabled === true);
      }
    } else if (op === "remove") {
      const { [id]: gone, ...left } = doc.providers;
      if (!Object.keys(left).length) await ref.delete();
      else await write(left, doc.active === id ? Object.keys(left)[0] : doc.active, doc.active === id ? false : existing.enabled === true);
    } else if (op !== "status") return res.status(400).json({ error: "Bad request" });
    const data = (await ref.get()).data();
    const now = readDoc(data), entry = now.providers[now.active];
    return res.status(200).json({
      saved: !!entry, enabled: !!(entry && data?.enabled), last4: entry?.last4 || "", provider: now.active,
      providers: Object.fromEntries(Object.entries(now.providers).map(([p, v]) => [p, { last4: v.last4, model: v.model || "" }])),
      ...(models.length ? { models: models.slice(0, 400) } : {}), usage: summarise(data?.usage)
    });
  } catch { return res.status(500).json({ error: "Could not save your settings." }); }
}
