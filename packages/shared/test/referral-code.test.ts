import assert from "node:assert/strict";
import test from "node:test";
import { onboardingSchema } from "../src/schemas.js";

test("normalizes referral codes before onboarding looks them up", () => {
  const input = {
    displayName: "New member",
    username: "new_member",
    countryCode: "US",
    referralCode: "  abC123  "
  };

  assert.equal(onboardingSchema.parse(input).referralCode, "ABC123");
});

test("keeps referral code optional", () => {
  const input = {
    displayName: "New member",
    username: "new_member",
    countryCode: "US"
  };

  assert.equal(onboardingSchema.parse(input).referralCode, undefined);
});
