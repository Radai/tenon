import { describe, it, expect } from "vitest";
import { ulid, ulidTimestamp, isValidUlid } from "../ulid";

const CROCKFORD_RE = /^[0-9A-HJKMNP-TV-Z]{26}$/;

describe("ulid", () => {
  it("generates 26-character Crockford Base32 string", () => {
    const id = ulid();
    expect(id).toHaveLength(26);
    expect(id).toMatch(CROCKFORD_RE);
  });

  it("generates unique IDs", () => {
    const ids = new Set(Array.from({ length: 100 }, () => ulid()));
    expect(ids.size).toBe(100);
  });

  it("monotonically increases within same millisecond", () => {
    const now = Date.now();
    const a = ulid(now);
    const b = ulid(now);
    const c = ulid(now);
    expect(b > a).toBe(true);
    expect(c > b).toBe(true);
  });

  it("sorts lexicographically in creation order across milliseconds", () => {
    const t1 = 1700000000000;
    const t2 = 1700000000001;
    const a = ulid(t1);
    const b = ulid(t2);
    expect(b > a).toBe(true);
  });

  it("encodes timestamp correctly", () => {
    const now = Date.now();
    const id = ulid(now);
    const extracted = ulidTimestamp(id);
    expect(extracted).toBe(now);
  });
});

describe("ulidTimestamp", () => {
  it("extracts timestamp from known ULID", () => {
    const time = 1720350000000;
    const id = ulid(time);
    expect(ulidTimestamp(id)).toBe(time);
  });

  it("throws on invalid character", () => {
    expect(() => ulidTimestamp("INVALID!ULID1234567890123")).toThrow(
      "Invalid ULID character",
    );
  });
});

describe("isValidUlid", () => {
  it("accepts valid ULID", () => {
    expect(isValidUlid(ulid())).toBe(true);
  });

  it("rejects too short", () => {
    expect(isValidUlid("01JXKA3B2C4D5E6F")).toBe(false);
  });

  it("rejects invalid characters", () => {
    expect(isValidUlid("01JXKA3B2C4D5E6F7G8HILOU!")).toBe(false);
  });

  it("rejects lowercase", () => {
    expect(isValidUlid("01jxka3b2c4d5e6f7g8h9j0k1")).toBe(false);
  });
});
