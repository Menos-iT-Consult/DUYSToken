import assert from "node:assert/strict";
import test from "node:test";
import { rewardBalanceUpdateForKyc } from "./reward-balance";

test("routes approved users' rewards to their claimable balance", () => {
  assert.deepEqual(rewardBalanceUpdateForKyc("APPROVED", "0.50000000"), {
    verifiedBalance: { increment: "0.50000000" }
  });
});

test("keeps rewards unverified until KYC is approved", () => {
  for (const status of ["NOT_STARTED", "PENDING", "REJECTED"] as const) {
    assert.deepEqual(rewardBalanceUpdateForKyc(status, "0.50000000"), {
      unverifiedBalance: { increment: "0.50000000" }
    });
  }
});
