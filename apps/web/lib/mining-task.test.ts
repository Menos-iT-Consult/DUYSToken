import assert from "node:assert/strict";
import test from "node:test";
import { miningTaskRewardSchema } from "@duys/shared";
import { normalizeMiningTaskUrl } from "./mining-task";

test("normalizes HTTPS task URLs before exact comparison", () => {
  assert.equal(
    normalizeMiningTaskUrl(" HTTPS://Example.com:443/post/1 "),
    "https://example.com/post/1"
  );
});

test("rejects malformed, insecure, and credential-bearing task URLs", () => {
  for (const value of ["not a url", "http://example.com/task", "https://user:pass@example.com/task"]) {
    assert.throws(() => normalizeMiningTaskUrl(value));
  }
});

test("accepts positive task rewards up to eight decimal places", () => {
  for (const value of ["0.00000001", "12", "99999999999999999999.12345678"]) {
    assert.equal(miningTaskRewardSchema.safeParse(value).success, true);
  }
  for (const value of ["0", "0.00000000", "-1", "1.123456789", "1e2"]) {
    assert.equal(miningTaskRewardSchema.safeParse(value).success, false);
  }
});
