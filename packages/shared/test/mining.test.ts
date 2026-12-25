import assert from "node:assert/strict";
import test from "node:test";
import {
  formatMiningRate,
  isMiningRestartEligible,
  MINING_RESTART_AFTER_HOURS
} from "../src/mining.js";

test("requires the full restart interval and rejects future or missing starts", () => {
  const startedAt = new Date("2025-01-01T00:00:00.000Z");
  const restartAt = new Date(startedAt.getTime() + MINING_RESTART_AFTER_HOURS * 60 * 60 * 1000);

  assert.equal(isMiningRestartEligible(null, restartAt), false);
  assert.equal(isMiningRestartEligible(new Date(restartAt.getTime() + 1), restartAt), false);
  assert.equal(isMiningRestartEligible(startedAt, new Date(restartAt.getTime() - 1)), false);
  assert.equal(isMiningRestartEligible(startedAt, restartAt), true);
});

test("removes only insignificant mining-rate zeroes", () => {
  assert.equal(formatMiningRate("1.00000000"), "1");
  assert.equal(formatMiningRate("0001.23000000"), "1.23");
  assert.equal(formatMiningRate("0.00000001"), "0.00000001");
  assert.equal(formatMiningRate("1.23456789"), "1.23456789");
  assert.equal(formatMiningRate(0), "0");
  assert.throws(() => formatMiningRate("-0.1"), RangeError);
  assert.throws(() => formatMiningRate("not-a-rate"), RangeError);
});
