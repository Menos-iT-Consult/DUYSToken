import assert from "node:assert/strict";
import test from "node:test";
import { exceedsClaimBudget, exceedsRewardBudget } from "./reward-budget";

test("allows reward credits up to the exact community cap", () => {
  assert.equal(exceedsRewardBudget("549999999.5", ["0.5"], 550000000), false);
});

test("rejects a credit that would exceed the community cap", () => {
  assert.equal(exceedsRewardBudget("549999999.5", ["0.50000001"], 550000000), true);
});

test("counts multiple credits in the same transaction against the cap", () => {
  assert.equal(exceedsRewardBudget("549999999", ["0.5", "0.5"], 550000000), false);
  assert.equal(exceedsRewardBudget("549999999", ["0.5", "0.50000001"], 550000000), true);
});

test("counts all previously signed claims toward the cumulative claim authorization cap", () => {
  assert.equal(exceedsClaimBudget("549999999.5", "0.5", 550000000), false);
  assert.equal(exceedsClaimBudget("549999999.5", "0.50000001", 550000000), true);
});
