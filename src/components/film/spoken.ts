/**
 * English text as it is said, for the on-device voice, which knows letters but not numbers:
 * "1 Samuel 17" becomes "First Samuel seventeen", and "3,000" becomes "three thousand".
 */
const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const ORDINAL = ["", "First", "Second", "Third"];

/** A whole number below a million in words. */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ` ${ONES[n % 10]}` : "");
  const [unit, name] = n < 1000 ? [100, "hundred"] : [1000, "thousand"];
  const rest = n % unit;
  const link = rest && rest < 100 ? " and " : " ";
  return `${numberWords(Math.floor(n / unit))} ${name}${rest ? link + numberWords(rest) : ""}`;
}

export function spokenEnglish(text: string): string {
  return text
    .replace(/[‘’]/g, "'")
    .replace(/^([123]) (?=[A-Z])/, (_, d: string) => `${ORDINAL[Number(d)]} `)
    .replace(/(\d)\s*[–-]\s*(?=\d)/g, "$1 to ")
    .replace(/\d{1,3}(?:,\d{3})+|\d+/g, (d) => {
      const n = Number(d.replace(/,/g, ""));
      return n < 1_000_000 ? numberWords(n) : d;
    });
}
