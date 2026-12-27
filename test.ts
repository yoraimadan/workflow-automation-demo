import { test } from "node:test";
import assert from "node:assert/strict";
import { Queue, mock, examples } from "./index.ts";
test("label evaluation", async () => {
  const q = new Queue();
  for (const [id, text] of examples) q.add(id, text);
  await q.drain(mock);
  assert.deepEqual(
    examples
      .filter(([id, , expected]) => q.get(id).state !== expected)
      .map((r) => r[0]),
    ["M7"],
  );
  assert.equal(q.get("M7").state, "review");
});
test("duplicates and concurrent drains", async () => {
  const q = new Queue();
  q.add("M1", "door");
  q.add("M1", "door");
  assert.throws(() => q.add("M1", "pipe"));
  await Promise.all([q.drain(mock), q.drain(mock)]);
  assert.deepEqual(q.get("M1").events, ["created", "attempt 1", "Facilities"]);
});
test("manual review on malformed or uncertain output", async () => {
  for (const value of [
    null,
    { team: "Other", confidence: 1 },
    { team: "IT", confidence: 2 },
    { team: "IT", confidence: 0.84 },
  ]) {
    const q = new Queue();
    q.add("M1", "issue");
    await q.drain({
      async predict() {
        return value;
      },
    });
    assert.equal(q.get("M1").state, "review");
    q.approve("M1", "IT");
    assert.equal(q.get("M1").state, "IT");
    assert.throws(() => q.approve("M1", "IT"));
  }
});
test("failure budget", async () => {
  const q = new Queue();
  q.add("M1", "issue");
  let calls = 0;
  await q.drain({
    async predict() {
      calls++;
      throw Error("offline");
    },
  });
  assert.equal(calls, 3);
  assert.equal(q.get("M1").state, "review");
});
test("transient recovery", async () => {
  const q = new Queue();
  q.add("M1", "issue");
  let calls = 0;
  await q.drain({
    async predict() {
      if (++calls === 1) throw Error();
      return { team: "IT", confidence: 0.85 };
    },
  });
  assert.equal(calls, 2);
  assert.equal(q.get("M1").state, "IT");
});
