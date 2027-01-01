// Two fake accounts against firestore.rules in Google's local emulator.
// Runs on GitHub (see .github/workflows/security-tests.yml).
import test, { before, after } from "node:test"; import fs from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteDoc } from "firebase/firestore";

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
