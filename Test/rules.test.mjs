// Two fake accounts against firestore.rules in Google's local emulator.
// Runs on GitHub (see .github/workflows/security-tests.yml).
import test, { before, after } from "node:test"; import fs from "node:fs"; import assert from "node:assert";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";

test("a backup can be restored into the database, without overwriting", async () => {
  const { initializeApp } = await import("firebase-admin/app");
  const { getFirestore, Timestamp } = await import("firebase-admin/firestore");
  const { backupPage, restoreDocs } = await import("../api/_lib/backup.js");
  const db = getFirestore(initializeApp({ projectId: "demo-backup" }, "backup"));
  await db.doc("users/u1").set({ name: "A", at: new Timestamp(5, 6000), list: [{ n: 1 }] });
  await db.doc("users/u2/usage/2027-01").set({ count: 3 }); // parent document does not exist
  const docs = [], queue = [...(await backupPage(db)).collections];
  while (queue.length) { const part = await backupPage(db, { collection: queue.shift() }); docs.push(...part.docs); queue.push(...part.collections); }
  assert.equal(docs.length, 2);
  await db.doc("users/u2/usage/2027-01").delete();
  await db.doc("users/u1").set({ name: "changed" });
  assert.deepEqual(await restoreDocs(db, JSON.parse(JSON.stringify(docs))), { added: 1, kept: 1 });
  assert.equal((await db.doc("users/u2/usage/2027-01").get()).data().count, 3);
  assert.equal((await db.doc("users/u1").get()).data().name, "changed");
  await db.doc("users/u1").delete();
  await restoreDocs(db, docs);
  assert.ok((await db.doc("users/u1").get()).data().at.isEqual(new Timestamp(5, 6000)));
});

let env, alice, bob, guest;
before(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-zyntra", firestore: { rules: fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8") } });
  alice = env.authenticatedContext("alice").firestore(); bob = env.authenticatedContext("bob").firestore(); guest = env.unauthenticatedContext().firestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "users/alice"), { memories: ["private"] });
    await setDoc(doc(db, "billing/alice"), { plan: "free" });
    await setDoc(doc(db, "projects/p1"), { ownerId: "alice", members: ["alice"], name: "P" });
    for (const p of ["userApiKeys/alice", "oauth_tokens/alice", "gameSaves/g__alice", "sharedChats/s1"]) await setDoc(doc(db, p), { uid: "alice" });
  });
});
after(() => env.cleanup());

test("a person's own data is readable by them only", async () => {
  await assertSucceeds(getDoc(doc(alice, "users/alice")));
  await assertFails(getDoc(doc(bob, "users/alice"))); await assertFails(getDoc(doc(guest, "users/alice")));
  await assertFails(setDoc(doc(bob, "users/alice"), { x: 1 }));
});
test("nobody can give themselves a plan", async () => {
  await assertFails(setDoc(doc(alice, "billing/alice"), { plan: "ultra" }));
  await assertFails(getDoc(doc(bob, "billing/alice")));
});
test("outsiders cannot touch a project or add themselves", async () => {
  await assertFails(getDoc(doc(bob, "projects/p1")));
  await assertFails(updateDoc(doc(bob, "projects/p1"), { members: ["alice", "bob"] }));
  await assertFails(deleteDoc(doc(bob, "projects/p1")));
  await assertFails(updateDoc(doc(alice, "projects/p1"), { ownerId: "bob" }));
});
test("server-only data is closed to every browser", async () => {
  for (const p of ["userApiKeys/alice", "oauth_tokens/alice", "gameSaves/g__alice", "sharedChats/s1"]) await assertFails(getDoc(doc(alice, p)));
});
