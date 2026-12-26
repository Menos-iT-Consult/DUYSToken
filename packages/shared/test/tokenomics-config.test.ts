import assert from "node:assert/strict";
import test from "node:test";
import { systemConfigValueSchemas } from "../src/config.js";

const defaultAllocation = {
  community_rewards: 55,
  ecosystem_growth: 12,
  liquidity_provision: 10,
  treasury_reserve: 10,
  core_contributors: 8,
  advisors: 3,
  launch_distribution: 2
};

test("accepts token allocation percentages that total 100", () => {
  assert.equal(systemConfigValueSchemas.tokenomics_allocation_percentages.safeParse(defaultAllocation).success, true);
});

test("rejects allocation percentages that do not total 100 or include unknown buckets", () => {
  assert.equal(systemConfigValueSchemas.tokenomics_allocation_percentages.safeParse({
    ...defaultAllocation,
    community_rewards: 54
  }).success, false);
  assert.equal(systemConfigValueSchemas.tokenomics_allocation_percentages.safeParse({
    ...defaultAllocation,
    bonus: 1
  }).success, false);
});
