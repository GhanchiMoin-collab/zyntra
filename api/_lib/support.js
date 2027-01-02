// START: Phase 6 support tickets (served through api/payment.js, so no new function)
export const TYPES = ["question", "bug", "feature", "feedback", "security"];
export const STATUSES = ["Received", "Investigating", "In Progress", "Waiting", "Resolved", "Closed"];
const clean = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const fail = (status, message) => ({ status, message });

export async function supportAction(action, { db, uid, email, isAdmin, body = {}, now = Date.now() }) {
  const col = db.collection("supportTickets");
  const mine = async () => (await col.where("uid", "==", uid).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
  if (action === "support-create") {
    const type = TYPES.includes(body.type) ? body.type : "question";
    const subject = clean(body.subject, 120), message = clean(body.message, 4000);
    if (!subject || !message) throw fail(400, "Add a subject and a message.");
    if ((await mine()).filter((t) => now - t.createdAt < 86400000).length >= 5) throw fail(429, "You can send 5 requests a day. Try again tomorrow.");
    const ref = await col.add({ uid, email: email || "", type, subject, message, status: "Received", reply: "", createdAt: now, updatedAt: now });
    return { id: ref.id };
  }
  if (action === "support-list") return { tickets: (await mine()).sort((a, b) => b.createdAt - a.createdAt) };
  if (!isAdmin) throw fail(403, "Admins only.");
  if (action === "support-admin-list") {
    const snap = await col.orderBy("createdAt", "desc").limit(100).get();
    return { tickets: snap.docs.map((d) => ({ id: d.id, ...d.data() })) };
  }
  if (action === "support-admin-update") {
    const id = clean(body.id, 100);
    if (!/^[\w-]+$/.test(id) || !STATUSES.includes(body.status)) throw fail(400, "Invalid ticket or status.");
    const ref = col.doc(id);
    if (!(await ref.get()).exists) throw fail(404, "Ticket not found.");
    await ref.update({ status: body.status, reply: clean(body.reply, 4000), updatedAt: now });
    return { ok: true };
  }
  throw fail(400, "Unknown action.");
}
// END: Phase 6
