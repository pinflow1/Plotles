// Turns what someone typed into an address that is safe to link to, or null
// when it is not one. Only web and email addresses pass: anything that starts
// with another scheme (javascript:, data: and so on) is refused.
export function normalizeLinkUrl(input: string): string | null {
  const text = input.trim();
  if (!text || /\s/.test(text)) return null;

  if (/^mailto:/i.test(text)) {
    return /^mailto:[^@\s/:]+@[^@\s/:]+\.[^@\s/:]+$/i.test(text) ? text : null;
  }
  if (/^[^@\s/:]+@[^@\s/:]+\.[^@\s/:]+$/.test(text)) return `mailto:${text}`;

  let address = text;
  if (!/^https?:\/\//i.test(text)) {
    if (/^[a-z][a-z0-9+-]*:/i.test(text)) return null; // some other scheme
    address = `https://${text}`;
  }
  try {
    const url = new URL(address);
    return url.hostname.includes(".") ? url.toString() : null;
  } catch {
    return null;
  }
}
