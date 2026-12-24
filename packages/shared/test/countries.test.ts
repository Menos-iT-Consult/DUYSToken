import assert from "node:assert/strict";
import test from "node:test";
import { ISO_COUNTRIES } from "../src/countries";

test("ISO country list includes searchable countries and territories", () => {
  const codes = new Set(ISO_COUNTRIES.map((country) => country.code));
  assert.ok(ISO_COUNTRIES.length >= 249);
  assert.equal(codes.size, ISO_COUNTRIES.length);
  assert.ok(codes.has("US"));
  assert.ok(codes.has("AX"));
  assert.ok(codes.has("GF"));
  assert.ok(codes.has("UM"));
});
