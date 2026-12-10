import { describe, expect, it } from "vitest";
import {
  isReservedUsername,
  normalizeUsername,
  validateUsernameFormat,
} from "@/lib/username";

describe("Username Validation Rules", () => {
  it("accepts valid lowercase alphanumeric and hyphenated usernames", () => {
    expect(validateUsernameFormat("aarav-mehta").valid).toBe(true);
    expect(validateUsernameFormat("dev99").valid).toBe(true);
    expect(validateUsernameFormat("abc").valid).toBe(true);
  });

  it("rejects reserved system route usernames", () => {
    for (const reserved of [
      "admin",
      "login",
      "register",
      "dashboard",
      "api",
      "hr",
      "reviewer",
      "contact",
      "about",
      "settings",
      "3c-test",
      "privacy",
      "terms",
    ]) {
      expect(isReservedUsername(reserved)).toBe(true);
      expect(validateUsernameFormat(reserved).valid).toBe(false);
    }
  });

  it("rejects uppercase, invalid symbols, too short/long, or bad hyphens", () => {
    expect(validateUsernameFormat("ab").valid).toBe(false);
    expect(validateUsernameFormat("a".repeat(21)).valid).toBe(false);
    expect(validateUsernameFormat("Aarav").valid).toBe(false);
    expect(validateUsernameFormat("-aarav").valid).toBe(false);
    expect(validateUsernameFormat("aarav-").valid).toBe(false);
    expect(validateUsernameFormat("aarav--dev").valid).toBe(false);
    expect(validateUsernameFormat("aarav_dev").valid).toBe(false);
  });

  it("normalizes arbitrary names into valid slugs", () => {
    expect(normalizeUsername("  Aarav Mehta!  ")).toBe("aarav-mehta");
  });
});
