// Backbone: the register and inventory system Murad built for his own stores (backbonesolutions.ai).
// Shown on the home page (panel 3) and at the end of /steps. Murad, 2026-12-04: "aside from my steps,
// this is the main tool that's running my actual retail stores."
// Only true claims: the product status matches backbonesolutions.ai/about (IMS and Scan2Stock live,
// the register in pilot); the card shop line is from his 11-14 reel. No customer counts or quotes.
// Murad, 2026-12-04: no iPad-only wording and no Clover; the register works on iPad, iPhone, Android
// or its own standalone terminal.

export const backbone = {
  chip: "The main tool in my stores",
  title: "Aside from the steps, this runs my stores.",
  summary: "Backbone is the register and inventory system I built with Claude Code for my own retail stores. Sales, stock and supplier invoices all go through it.",
  parts: [
    { id: "register", name: "The register. ", line: "Rings up sales on an iPad, iPhone, Android or its own standalone terminal, with rewards and age checks built in." },
    { id: "inventory", name: "Inventory. ", line: "Every sale updates the stock count. A low count drafts the reorder." },
    { id: "invoices", name: "Scan2Stock. ", line: "Scan a supplier invoice and every line goes into stock." },
    { id: "cards", name: "Card shops. ", line: "Trades, PSA orders and collectible categories. Ask the AI for a Charizard and it finds the exact match and how many you have." },
  ],
  status: "Backbone IMS and Scan2Stock are live. The register is in pilot.",
  cta: "See Backbone",
  href: "https://backbonesolutions.ai",
  callCta: "Book a call with Murad",
  callHref: "https://backbonesolutions.ai/consultation",
  maker: "Backbone Solutions LLC · Milwaukee, WI",
  // the short version at the end of /steps
  stepsNote: {
    eyebrow: "What runs my stores",
    title: "Aside from these steps, Backbone runs my stores.",
    text: "It's the register and inventory system I built with Claude Code. Sales, stock and supplier invoices all go through it.",
    cta: "See Backbone",
  },
};
