// ZYNTRA API SYSTEM: a signed-in person can use their own Groq key. Never falls back to the shared key.
import crypto from "crypto";
import { AsyncLocalStorage } from "async_hooks";
import { getAdminAuth, getAdminDb } from "./firebaseAdmin.js";
const store = new AsyncLocalStorage();
export const groqKey = () => {
  const own = store.getStore();
  if (own) own.used = true; // START/END: Phase 3 usage tracking
  return own?.key || process.env.GROQ_API_KEY;
};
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
    let key = null, owner = null;
    try {
      const { uid } = await getAdminAuth().verifyIdToken(token);
      const data = (await docFor(uid).get()).data();
      if (data?.enabled) { key = open(data.enc, uid); owner = uid; }
    } catch { return res.status(401).json({ error: "Could not check your API settings. Sign in again and retry." }); }
    if (!key) return handler(req, res);
    const json = res.json.bind(res);
    res.json = (body) => json(res.statusCode >= 400 && body?.error ? { ...body, error: "Your own Groq key could not complete this (check the key or its limit in Settings → API System)." } : body);
    // START: Phase 3 usage tracking
    const context = { key, used: false };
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
  const { op, key, adult, enabled } = req.body.groqKey;
  try {
    const ref = docFor(uid);
    if (op === "save") {
      if (adult !== true) return res.status(400).json({ error: "Only people 18 or older can add a key." });
      if (typeof key !== "string" || !/^gsk_[A-Za-z0-9]{20,200}$/.test(key.trim())) return res.status(400).json({ error: "That does not look like a Groq key." });
      const check = await fetch("https://api.groq.com/openai/v1/models", { headers: { Authorization: `Bearer ${key.trim()}` } });
      if (!check.ok) return res.status(400).json({ error: check.status === 401 ? "Groq rejected this key." : "Could not check the key. Try again." });
      await ref.set({ enc: seal(key.trim(), uid), last4: key.trim().slice(-4), enabled: true }, { merge: true });
    } else if (op === "mode") {
      if (!(await ref.get()).exists) return res.status(400).json({ error: "Add a key first." });
      await ref.update({ enabled: enabled === true });
    } else if (op === "remove") await ref.delete();
    else if (op !== "status") return res.status(400).json({ error: "Bad request" });
    const d = (await ref.get()).data();
    return res.status(200).json({ saved: !!d, enabled: !!d?.enabled, last4: d?.last4 || "", usage: summarise(d?.usage) });
  } catch { return res.status(500).json({ error: "Could not save your settings." }); }
}
