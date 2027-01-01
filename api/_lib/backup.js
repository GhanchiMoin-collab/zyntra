// START: Phase 4 backups
// Reads the database a page at a time for the owner's encrypted backup, and
// puts back records that are missing. It never overwrites. In _lib, so it is
// not a Vercel function. Only api/payment.js calls it, after the admin check.
const SKIP = new Set(["rateLimits", "voiceUsage", "errorLog"]); // short-lived counters and logs
const PAGE_BYTES = 2500000; // stays under Vercel's response size limit

function pack(v) {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(pack);
  if (typeof v.toDate === "function") return { __ts: [v.seconds, v.nanoseconds] };
  if (Buffer.isBuffer(v)) return { __bytes: v.toString("base64") };
  if (Object.getPrototypeOf(v) !== Object.prototype && Object.getPrototypeOf(v) !== null) throw new Error("This database holds a value type the backup cannot save.");
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]));
}
async function unpack(v) {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return Promise.all(v.map(unpack));
  if (v.__ts) { const { Timestamp } = await import("firebase-admin/firestore"); return new Timestamp(v.__ts[0], v.__ts[1]); }
  if (v.__bytes !== undefined) return Buffer.from(v.__bytes, "base64");
  const out = {};
  for (const [k, x] of Object.entries(v)) out[k] = await unpack(x);
  return out;
}

export async function backupPage(db, { collection, after } = {}) {
  if (!collection) return { collections: (await db.listCollections()).map((c) => c.id).filter((id) => !SKIP.has(id)) };
  // listDocuments also finds empty parents that only hold sub-collections
  const refs = (await db.collection(collection).listDocuments()).sort((a, b) => (a.id < b.id ? -1 : 1)).filter((r) => !after || r.id > after);
  const docs = [], collections = [];
  let size = 0, next = null;
  for (const ref of refs.slice(0, 100)) {
    const snap = await ref.get();
    if (snap.exists) {
      const doc = { path: ref.path, data: pack(snap.data()) };
      size += JSON.stringify(doc).length;
      docs.push(doc);
    }
    for (const sub of await ref.listCollections()) collections.push(sub.path);
    next = ref.id;
    if (size > PAGE_BYTES) break;
  }
  return { docs, collections, next: refs.length && next !== refs[refs.length - 1].id ? next : null };
}

export async function restoreDocs(db, docs) {
  let added = 0, kept = 0;
  for (const { path, data } of docs) {
    if (typeof path !== "string" || path.split("/").length % 2 !== 0 || !data || typeof data !== "object") throw new Error("That backup file is damaged.");
    try { await db.doc(path).create(await unpack(data)); added++; }
    catch (error) { if (error.code === 6 || /already exists/i.test(error.message)) kept++; else throw error; }
  }
  return { added, kept };
}
// END: Phase 4 backups
