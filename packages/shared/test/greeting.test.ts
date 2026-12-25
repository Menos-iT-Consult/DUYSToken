import assert from "node:assert/strict";
import test from "node:test";
import { getTimeBasedGreeting } from "../src/greeting.js";

test("uses local time to choose the greeting at each period boundary", () => {
  assert.equal(getTimeBasedGreeting(new Date(2025, 0, 1, 4)), "Good night");
  assert.equal(getTimeBasedGreeting(new Date(2025, 0, 1, 5)), "Good morning");
  assert.equal(getTimeBasedGreeting(new Date(2025, 0, 1, 12)), "Good afternoon");
  assert.equal(getTimeBasedGreeting(new Date(2025, 0, 1, 17)), "Good evening");
  assert.equal(getTimeBasedGreeting(new Date(2025, 0, 1, 21)), "Good night");
});
