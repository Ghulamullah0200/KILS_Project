import { RESERVED_USERNAMES } from "./constants";

export const USERNAME_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,18}[a-z0-9])$/;

export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
}

export function isReservedUsername(username: string): boolean {
  const lower = username.toLowerCase();
  if (lower.includes(".")) return true;
  return (RESERVED_USERNAMES as readonly string[]).includes(lower);
}

export function validateUsernameFormat(username: string): { valid: boolean; error?: string } {
  const normalized = username.trim();
  if (normalized.length < 3 || normalized.length > 20) {
    return { valid: false, error: "Username must be between 3 and 20 characters." };
  }
  if (normalized !== normalized.toLowerCase()) {
    return { valid: false, error: "Username must be lowercase." };
  }
  if (!/^[a-z0-9-]+$/.test(normalized)) {
    return {
      valid: false,
      error: "Username may only contain lowercase letters, numbers, and hyphens.",
    };
  }
  if (normalized.startsWith("-") || normalized.endsWith("-") || normalized.includes("--")) {
    return {
      valid: false,
      error: "Username cannot start or end with a hyphen, or contain consecutive hyphens.",
    };
  }
  if (isReservedUsername(normalized)) {
    return { valid: false, error: "This username is reserved and cannot be used." };
  }
  return { valid: true };
}
