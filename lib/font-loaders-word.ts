import { Arimo, Archivo_Narrow, Archivo_Black, Tinos, Cousine, Carlito, Caladea, Gelasio, EB_Garamond, Merriweather, Noto_Sans, Open_Sans, Fira_Sans, Montserrat, Comic_Neue, Anton, Inconsolata, Roboto_Mono, Roboto_Slab, Libre_Franklin, Cabin, Nunito_Sans, Source_Sans_3, Lora, Libre_Baskerville, Bodoni_Moda, Dancing_Script, Inter } from "next/font/google";

// Free look-alikes for Microsoft Word's own fonts.
// Every font is self-hosted by next/font at build time and set to preload: false, so a
// font file only downloads the first time someone picks that font. next/font reads these
// options at build time, so each call has to spell them out as literals. The variable
// names are used by lib/fonts.ts, so they have to match what is listed there.

const arimo = Arimo({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-arimo" });
const archivo_narrow = Archivo_Narrow({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-archivo-narrow" });
const archivo_black = Archivo_Black({ subsets: ["latin"], weight: ["400"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-archivo-black" });
const tinos = Tinos({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-tinos" });
const cousine = Cousine({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-cousine" });
const carlito = Carlito({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-carlito" });
const caladea = Caladea({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-caladea" });
const gelasio = Gelasio({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-gelasio" });
const eb_garamond = EB_Garamond({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-eb-garamond" });
const merriweather = Merriweather({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-merriweather" });
const noto_sans = Noto_Sans({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-noto-sans" });
const open_sans = Open_Sans({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-open-sans" });
const fira_sans = Fira_Sans({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-fira-sans" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-montserrat" });
const comic_neue = Comic_Neue({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-comic-neue" });
const anton = Anton({ subsets: ["latin"], weight: ["400"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-anton" });
const inconsolata = Inconsolata({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-inconsolata" });
const roboto_mono = Roboto_Mono({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-roboto-mono" });
const roboto_slab = Roboto_Slab({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-roboto-slab" });
const libre_franklin = Libre_Franklin({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-libre-franklin" });
const cabin = Cabin({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-cabin" });
const nunito_sans = Nunito_Sans({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-nunito-sans" });
const source_sans_3 = Source_Sans_3({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-source-sans-3" });
const lora = Lora({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-lora" });
const libre_baskerville = Libre_Baskerville({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-libre-baskerville" });
const bodoni_moda = Bodoni_Moda({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-bodoni-moda" });
const dancing_script = Dancing_Script({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-dancing-script" });
const inter = Inter({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-inter" });

export const wordFontVariables = [arimo, archivo_narrow, archivo_black, tinos, cousine, carlito, caladea, gelasio, eb_garamond, merriweather, noto_sans, open_sans, fira_sans, montserrat, comic_neue, anton, inconsolata, roboto_mono, roboto_slab, libre_franklin, cabin, nunito_sans, source_sans_3, lora, libre_baskerville, bodoni_moda, dancing_script, inter]
  .map((f) => f.variable)
  .join(" ");
