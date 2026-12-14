export const sensitivePatterns: readonly [string, RegExp][] = [
  [
    "potential API key",
    /\b(?:sk-[A-Za-z0-9_-]{8,}|ghp_[A-Za-z0-9]{8,}|xox[a-z]?-?[A-Za-z0-9-]{8,}|AKIA[A-Z0-9]{12,})\b/,
  ],
  ["bearer value", /\bBearer[ \t]+[A-Za-z0-9_+./=-]{8,}\b/],
  ["private key marker", /-----BEGIN [A-Z ]+-----/],
  ["email", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i],
  [
    "phone",
    /(?<![\w.-])(?:\+?1[ .-]?)?(?:\(\d{3}\)[ .-]?|\d{3}[ .-])\d{3}[ .-]?\d{4}(?![\w.-])|(?<![\w.-])(?:\+?1)?\d{10}(?![\w.-])|\+\d{1,3}(?:[ .-]\d{2,4}){2,4}\b/,
  ],
  ["currency amount", /\$\s*\d+(?:[.,]\d+)*/],
  ["opaque ID", /\b(?:[a-f0-9]{32}|[a-f0-9]{48})\b/i],
  ["Slack ID", /\b[CU]0[A-Z0-9]{8,}\b/],
  ["UUID", /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/i],
];

export function looksSensitive(message: string) {
  return sensitivePatterns.some(([, pattern]) => pattern.test(message));
}
