// Text colors for the manuscript. They stay inside the brand's monochrome
// palette (no accent hues): each theme offers the brand inks that read well on
// its own paper, plus a few neutrals in between.
//
// Brand values: Clay White #D8D2C4, Casper #C9C7C2, Gray #8E8E8E, Charcoal
// #242424, Deep Black #111111. Casper is too close to the light theme's paper
// (Clay White), and Charcoal too close to the dark theme's paper (Deep Black),
// so each is left out of the theme where it would barely show.
export type TextSwatch = { value: string; name: string };

export const TEXT_SWATCHES: Record<"light" | "dark", TextSwatch[]> = {
  light: [
    { value: "#111111", name: "Deep Black" },
    { value: "#242424", name: "Charcoal" },
    { value: "#3E3E3E", name: "Graphite" },
    { value: "#5E5E5E", name: "Slate" },
    { value: "#8E8E8E", name: "Gray" },
  ],
  dark: [
    { value: "#EFEBE1", name: "Ivory" },
    { value: "#D8D2C4", name: "Clay White" },
    { value: "#C9C7C2", name: "Casper" },
    { value: "#ABA79E", name: "Stone" },
    { value: "#8E8E8E", name: "Gray" },
  ],
};
