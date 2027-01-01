// START: Phase 4 error logging
// Records what broke in people's browsers, without accounts or chat content.
// Repeats of one error in a day are counted in one record; 14 days are kept.
// In _lib, so not a Vercel function. Server-only data under the Firestore rules.
import crypto from "crypto";
import { underDailyCap } from "./dailyCap.js";
import { clientKey } from "./rateLimit.js";

const KEEP_DAYS = 14;
export function scrub(text, max = 300) {
  return String(text || "")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\b(sk|gsk|AIza|ghp|xox[a-z]|Bearer)[-_ ]?[\w.\-]{8,}/g, "[key]")
    .replace(/[A-Za-z0-9_\-]{32,}/g, "[long value]")
    .replace(/[?#][^\s"')]*/g, "")
    .slice(0, max);
}

export async function recordError(db, req, now = new Date()) {
  const b = req.body || {};
  const message = scrub(b.message);
  if (!message) return false;
  if (!(await underDailyCap("errlog", clientKey(req), 20, db, now)) || !(await underDailyCap("errlog-all", "everyone", 500, db, now))) return false;
  const day = now.toISOString().slice(0, 10), where = scrub(b.where, 120), page = scrub(b.page, 60);
  const id = `${day}_${crypto.createHash("sha256").update(message + where).digest("hex").slice(0, 16)}`;
  const ref = db.collection("errorLog").doc(id);
  await db.runTransaction(async (tx) => {
    const old = (await tx.get(ref)).data();
    tx.set(ref, { day, message, where, page, browser: scrub(req.headers["user-agent"], 120), count: (old?.count || 0) + 1, last: now.getTime() });
  });
  return true;
}

export async function listErrors(db, now = new Date()) {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
  const old = await db.collection("errorLog").where("day", "<", cutoff).limit(200).get();
  await Promise.all(old.docs.map((d) => d.ref.delete()));
  const snap = await db.collection("errorLog").orderBy("last", "desc").limit(50).get();
  return snap.docs.map((d) => d.data());
}
// END: Phase 4 error logging
