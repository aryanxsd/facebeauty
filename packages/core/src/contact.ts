import type { LeadChannel } from "./types";

// One canonical form per contact, so "delete my data" finds every copy.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Lowercased, trimmed email, or null if it doesn't look like one. */
export function normalizeEmail(raw: string): string | null {
  const v = raw.trim().toLowerCase();
  return v.length <= 254 && EMAIL.test(v) ? v : null;
}

/**
 * Indian mobile number as +91XXXXXXXXXX, or null. Accepts spaces, dashes, brackets and a
 * +91 / 91 / 0 prefix. Mobile numbers start with 6–9.
 */
export function normalizeIndianMobile(raw: string): string | null {
  let digits = raw.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

export function normalizeContact(channel: LeadChannel, raw: string): string | null {
  return channel === "email" ? normalizeEmail(raw) : normalizeIndianMobile(raw);
}

/** Guesses the channel from what someone typed (for the delete command). */
export function normalizeAnyContact(raw: string): string | null {
  return normalizeEmail(raw) ?? normalizeIndianMobile(raw);
}
