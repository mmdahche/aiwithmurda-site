import { stepsSections } from "./steps.js";
import { safetyPage, safetySections } from "./safety.js";
import { featuredTool } from "./tools.js";

/*
  The library wall: one reel-style card per setup, the Duet safety steps and the free kit.
  Every word on a card comes from steps.js, safety.js or tools.js unchanged. This file only adds
  tags (which AI tools a setup uses, which job it helps with), the word that gets the blue caption
  box, and where the card goes.
*/

// Filter chips, in the order they show. `match` reads a card's tags.
export const libraryFilters = [
  { id: "all", label: "All" },
  { id: "store", group: "job", label: "Your store", match: (card) => card.job === "store" },
  { id: "video", group: "job", label: "Videos", match: (card) => card.job === "video" },
  { id: "safety", group: "job", label: "Safety", match: (card) => card.job === "safety" },
  { id: "kit", group: "job", label: "Kits", match: (card) => card.job === "kit" },
  { id: "chatgpt", group: "tool", label: "ChatGPT", match: (card) => card.tools.includes("ChatGPT") },
  { id: "claude", group: "tool", label: "Claude", match: (card) => card.tools.includes("Claude") },
  { id: "claude-code", group: "tool", label: "Claude Code", match: (card) => card.tools.includes("Claude Code") },
  { id: "gemini", group: "tool", label: "Gemini", match: (card) => card.tools.includes("Gemini") },
  { id: "duet", group: "tool", label: "Claude Duet", match: (card) => card.tools.includes("Claude Duet") },
  { id: "muse", group: "tool", label: "Muse", match: (card) => card.tools.includes("Muse") },
];

// Per setup: the AI tools it uses, its job, and the word of its title that gets the caption box.
const setupTags = {
  stock: { tools: ["ChatGPT", "Claude"], job: "store", hl: "stock" },
  feature: { tools: ["Claude"], job: "store", hl: "feature" },
  chatgpt: { tools: ["ChatGPT"], job: "store", hl: "ChatGPT" },
  reviews: { tools: ["Gemini"], job: "store", hl: "reviews" },
  sales: { tools: ["Claude"], job: "store", hl: "sheet" },
  editing: { tools: ["Claude Code"], job: "video", hl: "edits" },
  invoice: { tools: ["ChatGPT", "Claude"], job: "store", hl: "invoice" },
  "store-page": { tools: ["ChatGPT", "Claude"], job: "store", hl: "once" },
};

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// Searchable text for a card: everything a visitor could remember from the video.
const haystack = (...parts) => parts.flat(3).filter(Boolean).join(" ").toLowerCase();

export const setupCards = stepsSections.map((section, index) => {
  const tags = setupTags[section.id] || { tools: [], job: "store", hl: "" };
  return {
    id: section.id,
    kind: "setup",
    keyword: "STEPS",
    n: index + 1,
    title: section.title,
    hl: tags.hl,
    video: section.video,
    tools: tags.tools,
    job: tags.job,
    meta: [plural(section.steps.length, "step"), section.prompts.length ? plural(section.prompts.length, "prompt") : null].filter(Boolean).join(" · "),
    href: `/steps#${section.id}`,
    section,
    search: haystack(section.title, section.video, tags.tools, section.steps, section.prompts.map((p) => [p.label, p.text]), section.catches),
  };
});

const safetyPrompts = safetySections.reduce((sum, section) => sum + section.prompts.length, 0);

export const safetyCard = {
  id: "safety",
  kind: "guide",
  keyword: "SAFETY",
  title: safetyPage.title,
  hl: "safety",
  video: null,
  tools: ["Claude Duet"],
  job: "safety",
  meta: [plural(safetySections.length, "step"), plural(safetyPrompts, "prompt")].join(" · "),
  href: "/safety",
  isNew: true,
  search: haystack(safetyPage.title, safetyPage.lede, "duet computer use apps folders rules", safetySections.map((s) => [s.title, s.steps, s.catches])),
};

export const kitCard = {
  id: featuredTool.slug,
  kind: "kit",
  keyword: featuredTool.price.toUpperCase(),
  title: featuredTool.name,
  hl: "Muse",
  video: featuredTool.audience,
  tools: ["Muse"],
  job: "kit",
  meta: featuredTool.priceDetail,
  href: featuredTool.href,
  search: haystack(featuredTool.name, featuredTool.audience, featuredTool.summary, "facebook marketplace muse kit ebook"),
};

export const libraryCards = [safetyCard, ...setupCards, kitCard];

export const libraryCounts = {
  setups: setupCards.length,
  guides: 1,
  kits: 1,
};
