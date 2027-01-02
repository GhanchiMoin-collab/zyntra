import test from "node:test"; import assert from "node:assert";
import { supportAction } from "../api/_lib/support.js";
function fakeDb() {
  const rows = new Map(); const snap = (a) => ({ docs: a.map(([id, d]) => ({ id, data: () => d })) });
  return { collection: () => ({
    add: async (d) => { const id = "t" + rows.size; rows.set(id, d); return { id }; },
    where: (k, _, v) => ({ get: async () => snap([...rows].filter(([, d]) => d[k] === v)) }),
    orderBy: () => ({ limit: () => ({ get: async () => snap([...rows]) }) }),
    doc: (id) => ({ get: async () => ({ exists: rows.has(id) }), update: async (p) => Object.assign(rows.get(id), p) }),
  }) };
}
test("support: users see only their own, admins only manage, daily cap", async () => {
  const db = fakeDb(), a = { db, uid: "a", body: { subject: "s", message: "m" } };
  await supportAction("support-create", a);
  assert.equal((await supportAction("support-list", { db, uid: "b" })).tickets.length, 0);
  await assert.rejects(supportAction("support-admin-list", a), { status: 403 });
  await assert.rejects(supportAction("support-create", { ...a, body: {} }), { status: 400 });
  await supportAction("support-admin-update", { db, isAdmin: true, body: { id: "t0", status: "Resolved", reply: "done" } });
  assert.equal((await supportAction("support-list", a)).tickets[0].status, "Resolved");
  for (let i = 0; i < 4; i++) await supportAction("support-create", a);
  await assert.rejects(supportAction("support-create", a), { status: 429 });
});
