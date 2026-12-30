const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU_PATTERN = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const PHONE_CHARS_PATTERN = /^[+\d\s()-]+$/;
const ORDER_CODE_PATTERN = /^[A-Z0-9-]+$/i;
const LETTER_PATTERN = /\p{L}/gu;
const MAX_TWO_DECIMALS_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length > 0 && trimmed.length <= 150 && EMAIL_PATTERN.test(trimmed);
}

export function isValidSlug(value: string): boolean {
  return SLUG_PATTERN.test(value.trim());
}

export function isValidSku(value: string): boolean {
  return SKU_PATTERN.test(value.trim());
}

export function isValidPersonName(value: string): boolean {
  const trimmed = value.trim();
  const letters = trimmed.match(LETTER_PATTERN) ?? [];
  return letters.length >= 2;
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 20 || !PHONE_CHARS_PATTERN.test(trimmed)) {
    return false;
  }
  const digitsOnly = trimmed.replace(/\D/g, "");
  return digitsOnly.length >= 7 && digitsOnly.length <= 15;
}

export function isValidOrderCode(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.length >= 3 &&
    trimmed.length <= 32 &&
    ORDER_CODE_PATTERN.test(trimmed)
  );
}

export function hasMaxTwoDecimals(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  return trimmed.length > 0 && MAX_TWO_DECIMALS_PATTERN.test(trimmed);
}

export function isIntegerString(rawValue: string): boolean {
  const trimmed = rawValue.trim();
  if (!trimmed) return false;
  const num = Number(trimmed);
  return Number.isInteger(num);
}
