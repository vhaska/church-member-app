import assert from "node:assert/strict";
import test from "node:test";
import { databaseUnavailableMessage, withDatabaseFeedback } from "../src/lib/database/database-error.ts";

test("connection and pool failures return a message without database details", async () => {
  for (const error of [{ errorCode: "P1001" }, { code: "P1017" }, { code: "P2024" }]) {
    const result = await withDatabaseFeedback(async () => {
      throw Object.assign(new Error("private database host"), error);
    });
    assert.deepEqual(result, { error: databaseUnavailableMessage });
  }
});

test("Prisma initialization errors can omit the connection error code", async () => {
  const error = Object.assign(new Error("Can't reach database server at private-host"), {
    name: "PrismaClientInitializationError",
  });
  assert.deepEqual(await withDatabaseFeedback(async () => { throw error; }), { error: databaseUnavailableMessage });
});

test("configuration and framework exceptions are propagated unchanged", async () => {
  for (const error of [Object.assign(new Error("Access denied"), { errorCode: "P1000" }), new Error("NEXT_REDIRECT")]) {
    await assert.rejects(withDatabaseFeedback(async () => { throw error; }), (actual) => actual === error);
  }
});

test("successful and invalid-credential form responses pass through", async () => {
  for (const state of [{ invitation: "test-token" }, { error: "Sign-in failed." }]) {
    assert.equal(await withDatabaseFeedback(async () => state), state);
  }
});

test("raw queries distinguish PostgreSQL connection failures from SQL errors", async () => {
  const rawError = (kind) => Object.assign(new Error("Raw query failed"), {
    code: "P2010",
    meta: { driverAdapterError: { cause: { kind } } },
  });
  assert.deepEqual(await withDatabaseFeedback(async () => { throw rawError("DatabaseNotReachable"); }),
    { error: databaseUnavailableMessage });
  const sqlError = rawError("postgres");
  await assert.rejects(withDatabaseFeedback(async () => { throw sqlError; }), (error) => error === sqlError);
});
