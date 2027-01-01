// START: Phase 1 security
// A daily per-visitor cap stored in Firestore, so it holds across server
// instances (the in-memory limiter resets on each one). Server-only data:
// the Firestore rules deny browsers by default. In _lib, so it is not a
// Vercel function. If the database is down, voice keeps working and the
// per-minute limiter still applies.
import crypto from "crypto";
import { getAdminDb } from "./firebaseAdmin.js";

export async function underDailyCap(kind, client, max, db, now = new Date()) {
  try {
    const store = db || getAdminDb();
    const day = now.toISOString().slice(0, 10);
    const who = crypto.createHash("sha256").update(String(client)).digest("hex").slice(0, 24);
    const ref = store.collection("voiceUsage").doc(`${day}_${kind}_${who}`);
    return await store.runTransaction(async (tx) => {
      const used = (await tx.get(ref)).data()?.count || 0;
      if (used >= max) return false;
      tx.set(ref, { count: used + 1, day });
      return true;
    });
  } catch (error) {
    console.error("daily cap check failed:", error.message);
    return true;
  }
}
// END: Phase 1 security
