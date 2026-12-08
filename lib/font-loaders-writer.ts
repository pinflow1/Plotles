import { Literata, Charis_SIL, Playfair_Display, PT_Serif, Crimson_Pro, Spectral, Vollkorn, Alegreya, Cormorant_Garamond, Noto_Serif, Bitter, Courier_Prime, IBM_Plex_Mono, IBM_Plex_Serif, IBM_Plex_Sans, Special_Elite, Caveat, Lato, Roboto, Poppins, Raleway, Nunito, Work_Sans } from "next/font/google";

// Fonts popular in writing and reading apps.
// Every font is self-hosted by next/font at build time and set to preload: false, so a
// font file only downloads the first time someone picks that font. next/font reads these
// options at build time, so each call has to spell them out as literals. The variable
// names are used by lib/fonts.ts, so they have to match what is listed there.

const literata = Literata({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-literata" });
const charis_sil = Charis_SIL({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-charis-sil" });
const playfair_display = Playfair_Display({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-playfair-display" });
const pt_serif = PT_Serif({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-pt-serif" });
const crimson_pro = Crimson_Pro({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-crimson-pro" });
const spectral = Spectral({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-spectral" });
const vollkorn = Vollkorn({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-vollkorn" });
const alegreya = Alegreya({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-alegreya" });
const cormorant_garamond = Cormorant_Garamond({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-cormorant-garamond" });
const noto_serif = Noto_Serif({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-noto-serif" });
const bitter = Bitter({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-bitter" });
const courier_prime = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-courier-prime" });
const ibm_plex_mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-ibm-plex-mono" });
const ibm_plex_serif = IBM_Plex_Serif({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-ibm-plex-serif" });
const ibm_plex_sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-ibm-plex-sans" });
const special_elite = Special_Elite({ subsets: ["latin"], weight: ["400"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-special-elite" });
const caveat = Caveat({ subsets: ["latin"], weight: ["400", "700"], style: ["normal"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-caveat" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-lato" });
const roboto = Roboto({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-roboto" });
const poppins = Poppins({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-poppins" });
const raleway = Raleway({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-raleway" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-nunito" });
const work_sans = Work_Sans({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], display: "swap", preload: false, adjustFontFallback: false, variable: "--font-work-sans" });

export const writerFontVariables = [literata, charis_sil, playfair_display, pt_serif, crimson_pro, spectral, vollkorn, alegreya, cormorant_garamond, noto_serif, bitter, courier_prime, ibm_plex_mono, ibm_plex_serif, ibm_plex_sans, special_elite, caveat, lato, roboto, poppins, raleway, nunito, work_sans]
  .map((f) => f.variable)
  .join(" ");
