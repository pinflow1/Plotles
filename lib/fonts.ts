// The font picker's catalog. Word's own font files can't be shipped, so each Word name
// is backed by a free look-alike built to match its look (and, for the common ones, its
// size and spacing); the Word name stays in the stack as a fallback. The look-alikes
// are loaded by lib/font-loaders-word.ts and lib/font-loaders-writer.ts, and each
// "var(--font-...)" below has to match a variable declared there.

export type FontGroupId = "plotless" | "word" | "writing";
export type FontOption = { id: string; label: string; group: FontGroupId; stack: string };

export const SYSTEM_SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif';

export const FONT_GROUPS: { id: FontGroupId; label: string }[] = [
  { id: "plotless", label: "Plotless" },
  { id: "word", label: "Word" },
  { id: "writing", label: "Writing apps" },
];

export const FONTS: FontOption[] = [
  { id: "serif", label: "Fraunces", group: "plotless", stack: "var(--font-fraunces)" },
  { id: "serif-classic", label: "Source Serif", group: "plotless", stack: "var(--font-source-serif)" },
  { id: "sans", label: "Clean Sans", group: "plotless", stack: SYSTEM_SANS },
  { id: "arial", label: "Arial", group: "word", stack: "var(--font-arimo), Arial, sans-serif" },
  { id: "arial-black", label: "Arial Black", group: "word", stack: "var(--font-archivo-black), \"Arial Black\", sans-serif" },
  { id: "arial-narrow", label: "Arial Narrow", group: "word", stack: "var(--font-archivo-narrow), \"Arial Narrow\", sans-serif" },
  { id: "baskerville-old-face", label: "Baskerville Old Face", group: "word", stack: "var(--font-libre-baskerville), \"Baskerville Old Face\", serif" },
  { id: "bodoni-mt", label: "Bodoni MT", group: "word", stack: "var(--font-bodoni-moda), \"Bodoni MT\", serif" },
  { id: "brush-script-mt", label: "Brush Script MT", group: "word", stack: "var(--font-dancing-script), \"Brush Script MT\", cursive" },
  { id: "calibri", label: "Calibri", group: "word", stack: "var(--font-carlito), Calibri, sans-serif" },
  { id: "cambria", label: "Cambria", group: "word", stack: "var(--font-caladea), Cambria, serif" },
  { id: "candara", label: "Candara", group: "word", stack: "var(--font-nunito-sans), Candara, sans-serif" },
  { id: "century-gothic", label: "Century Gothic", group: "word", stack: "var(--font-montserrat), \"Century Gothic\", sans-serif" },
  { id: "century-schoolbook", label: "Century Schoolbook", group: "word", stack: "var(--font-merriweather), \"Century Schoolbook\", serif" },
  { id: "comic-sans-ms", label: "Comic Sans MS", group: "word", stack: "var(--font-comic-neue), \"Comic Sans MS\", cursive" },
  { id: "consolas", label: "Consolas", group: "word", stack: "var(--font-inconsolata), Consolas, monospace" },
  { id: "constantia", label: "Constantia", group: "word", stack: "var(--font-lora), Constantia, serif" },
  { id: "corbel", label: "Corbel", group: "word", stack: "var(--font-source-sans-3), Corbel, sans-serif" },
  { id: "courier-new", label: "Courier New", group: "word", stack: "var(--font-cousine), \"Courier New\", monospace" },
  { id: "franklin-gothic", label: "Franklin Gothic", group: "word", stack: "var(--font-libre-franklin), \"Franklin Gothic Medium\", sans-serif" },
  { id: "garamond", label: "Garamond", group: "word", stack: "var(--font-eb-garamond), Garamond, serif" },
  { id: "georgia", label: "Georgia", group: "word", stack: "var(--font-gelasio), Georgia, serif" },
  { id: "gill-sans-mt", label: "Gill Sans MT", group: "word", stack: "var(--font-cabin), \"Gill Sans MT\", sans-serif" },
  { id: "helvetica-neue", label: "Helvetica Neue", group: "word", stack: "var(--font-inter), \"Helvetica Neue\", Helvetica, sans-serif" },
  { id: "impact", label: "Impact", group: "word", stack: "var(--font-anton), Impact, sans-serif" },
  { id: "lucida-console", label: "Lucida Console", group: "word", stack: "var(--font-roboto-mono), \"Lucida Console\", monospace" },
  { id: "rockwell", label: "Rockwell", group: "word", stack: "var(--font-roboto-slab), Rockwell, serif" },
  { id: "segoe-ui", label: "Segoe UI", group: "word", stack: "var(--font-open-sans), \"Segoe UI\", sans-serif" },
  { id: "times-new-roman", label: "Times New Roman", group: "word", stack: "var(--font-tinos), \"Times New Roman\", serif" },
  { id: "trebuchet-ms", label: "Trebuchet MS", group: "word", stack: "var(--font-fira-sans), \"Trebuchet MS\", sans-serif" },
  { id: "verdana", label: "Verdana", group: "word", stack: "var(--font-noto-sans), Verdana, sans-serif" },
  { id: "literata", label: "Literata", group: "writing", stack: "var(--font-literata), serif" },
  { id: "charis-sil", label: "Charis SIL", group: "writing", stack: "var(--font-charis-sil), serif" },
  { id: "lora", label: "Lora", group: "writing", stack: "var(--font-lora), serif" },
  { id: "merriweather", label: "Merriweather", group: "writing", stack: "var(--font-merriweather), serif" },
  { id: "playfair-display", label: "Playfair Display", group: "writing", stack: "var(--font-playfair-display), serif" },
  { id: "pt-serif", label: "PT Serif", group: "writing", stack: "var(--font-pt-serif), serif" },
  { id: "crimson-pro", label: "Crimson Pro", group: "writing", stack: "var(--font-crimson-pro), serif" },
  { id: "spectral", label: "Spectral", group: "writing", stack: "var(--font-spectral), serif" },
  { id: "vollkorn", label: "Vollkorn", group: "writing", stack: "var(--font-vollkorn), serif" },
  { id: "alegreya", label: "Alegreya", group: "writing", stack: "var(--font-alegreya), serif" },
  { id: "cormorant-garamond", label: "Cormorant Garamond", group: "writing", stack: "var(--font-cormorant-garamond), serif" },
  { id: "eb-garamond", label: "EB Garamond", group: "writing", stack: "var(--font-eb-garamond), serif" },
  { id: "libre-baskerville", label: "Libre Baskerville", group: "writing", stack: "var(--font-libre-baskerville), serif" },
  { id: "noto-serif", label: "Noto Serif", group: "writing", stack: "var(--font-noto-serif), serif" },
  { id: "bitter", label: "Bitter", group: "writing", stack: "var(--font-bitter), serif" },
  { id: "courier-prime", label: "Courier Prime", group: "writing", stack: "var(--font-courier-prime), monospace" },
  { id: "ibm-plex-mono", label: "IBM Plex Mono", group: "writing", stack: "var(--font-ibm-plex-mono), monospace" },
  { id: "ibm-plex-serif", label: "IBM Plex Serif", group: "writing", stack: "var(--font-ibm-plex-serif), serif" },
  { id: "ibm-plex-sans", label: "IBM Plex Sans", group: "writing", stack: "var(--font-ibm-plex-sans), sans-serif" },
  { id: "special-elite", label: "Special Elite", group: "writing", stack: "var(--font-special-elite), monospace" },
  { id: "caveat", label: "Caveat", group: "writing", stack: "var(--font-caveat), cursive" },
  { id: "lato", label: "Lato", group: "writing", stack: "var(--font-lato), sans-serif" },
  { id: "roboto", label: "Roboto", group: "writing", stack: "var(--font-roboto), sans-serif" },
  { id: "poppins", label: "Poppins", group: "writing", stack: "var(--font-poppins), sans-serif" },
  { id: "raleway", label: "Raleway", group: "writing", stack: "var(--font-raleway), sans-serif" },
  { id: "nunito", label: "Nunito", group: "writing", stack: "var(--font-nunito), sans-serif" },
  { id: "work-sans", label: "Work Sans", group: "writing", stack: "var(--font-work-sans), sans-serif" },
  { id: "inter", label: "Inter", group: "writing", stack: "var(--font-inter), sans-serif" },
];

// The first three ids are the original choices; they keep working for anyone who saved one.
export const DEFAULT_FONT_ID = "serif";

export function isFontId(value: unknown): value is string {
  return typeof value === "string" && FONTS.some((f) => f.id === value);
}

function byId(id: string): FontOption {
  return FONTS.find((f) => f.id === id) ?? FONTS[0];
}

export function fontLabel(id: string): string {
  return byId(id).label;
}

export function fontStack(id: string): string {
  return byId(id).stack;
}
