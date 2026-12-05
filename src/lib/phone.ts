/** Remove spaces, dashes, dots and parentheses; a leading "00" becomes "+". */
export function normalize(raw: string): string {
  let v = (raw ?? "").replace(/[\s\-.()]/g, "");
  if (v.startsWith("00")) v = "+" + v.slice(2);
  return v;
}

export function isValidE164(value: string | null | undefined): boolean {
  return !!value && /^\+[1-9]\d{7,14}$/.test(value);
}
