// Local UI contract tests for the public site: the home page, /steps, /safety, /tools, /about, Terms and Privacy
// in the Stage look (Dec 2026: the site header with the live follower count and a Follow link, the reel-cover
// library, the reel player, fill-in prompts), the Muse Control Kit sales page at /tools/musekit with its own
// focused header and footer, plus the admin workspace and OBS overlay routes that must stay as they were.
// /steps and /safety keep every word of steps.js and safety.js, and their ManyChat deep links (/steps#stock).
// The kit page is checked in its go-live state (Murad via Noor, Nov 15): every buy button goes to the one
// Whop checkout, the hero shows the 16:9 kit image until the sales video exists, story and refunds stay off
// the page until their text is set in museKit.js, and no public page shows a placeholder.
// Since Nov 24 the kit is free on Whop (Murad via Noor): the checkout link is unchanged, the price reads "Free"
// with no billing line, the buy buttons say "Get the free kit", and no page says "$27" or "one time".
// Runs against the Vite dev server. Auth and every /api route are mocked, cross-origin requests are blocked;
// nothing here charges a card, creates a customer or contacts production.
//
//   npx vite --port 5301 --host 127.0.0.1 --strictPort
//   SALES_TEST_URL=http://127.0.0.1:5301 node scripts/smoke-sales-page.mjs
//
// Optional: SALES_TEST_OUTPUT (screenshots + report.json), PLAYWRIGHT_CHANNEL (default "chrome").
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";
import { automationText, checkoutHref, checkoutIsPlaceholder, faq, footerNotes, headline, kitPieces, museKit, painLine, sellerKeeps, setups } from "../src/data/museKit.js";
import { publicPageMetadata } from "../src/data/siteMetadata.js";
import { featuredTool, tools } from "../src/data/tools.js";
import { stepsPage, stepsSections } from "../src/data/steps.js";
import { safetyPage, safetySections } from "../src/data/safety.js";
import { libraryCards, setupCards } from "../src/data/library.js";
import { shortDate, updates } from "../src/data/updates.js";

const base = (process.env.SALES_TEST_URL || "http://127.0.0.1:5301").replace(/\/+$/, "");
assert(["127.0.0.1", "localhost"].includes(new URL(base).hostname), "Tests must target a local dev server");
const output = process.env.SALES_TEST_OUTPUT || path.join(os.tmpdir(), "aiwm-sales-tests");
await fs.mkdir(output, { recursive: true });

// Viewports where layout matters (phone first: almost every visitor comes from Instagram).
const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];
const phone = { width: 390, height: 844 };
const salesH1 = "This kit makes it a few photos and a yes.";
const homeH1 = "Download it. Make it yours.";
const KIT = "/tools/musekit";
// Site pages: the Stage look, with the site header (Setups, Safety, Tools, About Murad, the live follower count,
// Follow) and the site footer.
const sitePages = [
  { route: "/", h1: homeH1 },
  { route: "/steps", h1: stepsPage.title },
  { route: "/safety", h1: safetyPage.title },
  { route: "/tools", h1: "Tools" },
  { route: "/about", h1: "I'm Murad. I build around real problems." },
  { route: "/terms", h1: "Terms of Service" },
  { route: "/privacy", h1: "Privacy Policy" },
];
const navLinks = [{ text: "Setups", href: "/steps" }, { text: "Safety", href: "/safety" }, { text: "Tools", href: "/tools" }, { text: "About Murad", href: "/about" }];
const INSTAGRAM_URL = "https://www.instagram.com/aiwithmurda/";
const YOUTUBE_URL = "https://www.youtube.com/channel/UC9iGjtlA3R4vopdNLTGbnuw";
// The live follower count: the header and footer show it from one same-origin GET to /api/followers/live (the
// endpoint the OBS ticker uses). Test numbers, mocked here; only connected platforms are named.
// The same shape as the live endpoint (the admin workspace reads every field), with test numbers.
const followerSource = (key, label, count) => ({
  key, label, platformMetric: "followers", mode: "test", cadence: "test", configured: count !== null, connected: count !== null,
  eventDriven: false, count, previousCount: count, delta: 0, lastChangeDelta: 0, status: count === null ? "not-connected" : "live",
  detail: "Test source.", precision: "exact", username: "aiwithmurda", displayName: "aiwithmurda", profileUrl: null,
  lastUpdatedAt: "2026-12-13T00:00:00.000Z", lastChangedAt: "2026-12-13T00:00:00.000Z",
});
const liveFollowers = {
  ok: true,
  mode: "verified-social-metrics",
  total: 1234,
  connectedSourceCount: 2,
  sources: [followerSource("instagram", "Instagram", 1000), followerSource("youtube", "YouTube", 234), followerSource("tiktok", "TikTok", null)],
  storageReady: true,
  lastChange: null,
  refreshMs: 30000,
  checkedAt: "2026-12-13T00:00:00.000Z",
};
const liveFollowersShown = { n: "1,234", label: "followers", where: "live from Instagram and YouTube" };
let followersDown = false; // the endpoint answers without a real total: the site must show no number
// The one /api/ call a public site page may make: the live follower count.
const isFollowerCall = (r) => r.sameOrigin && r.method === "GET" && r.path === "/api/followers/live";
// Old products and pages taken off the site: their names may not appear in public text or links.
const oldProductNames = ["Future Proof Method", "New Wave", "Operator Bundle", "Operator Toolkit", "Operator Arsenal", "Operator Sampler", "Starter Pack", "Check It First", "Inbox Cleanup", "Operator Updates", "My Downloads", "Build log archive"];

// The owner's brief, section 6: the two setups, word for word.
const briefSetups = [
  { name: "Ask me first", text: "Muse writes your listings and drafts every reply to buyers. Nothing goes out until you say yes. Best if you're new to Muse." },
  { name: "Automatic", text: "You still approve every listing and its price. Once you've answered Muse's questions about an item, Muse answers buyers about that item by itself. Every price you agree to waits for your yes, and when a buyer asks to come by, Muse asks you which day and time work before it tells them." },
];
// The brief, section 11: questions the FAQ must include.
const requiredQuestions = [
  "Do I need Muse?",
  "Will Muse post or message buyers without my approval?",
  "Which setup should I pick?",
  "Does this guarantee sales?",
];

// Go-live facts from Murad (relayed by Noor, Nov 15). The live kit page has no placeholders.
// Every buy button goes to this one Whop checkout. Since Nov 24 it is free; the link is unchanged.
const whopCheckoutUrl = "https://whop.com/checkout/plan_u1TnTYybKdPk7/";
// The free kit (Murad via Noor, Nov 24), word for word.
const kitPrice = "Free";
const buyLabel = "Get the free kit"; // the hero, price card and FAQ buttons
const headerBuyLabel = "Get the kit"; // the kit page header's small button stays as it was
const heroBuyMeta = "Free. You get it through Whop."; // the line under the hero button
const kitDescriptionEnd = "Free, through Whop."; // the end of the kit's meta, og and twitter description
// The /tools card and the home featured panel read "Free | Ebook + 2 prompts".
const kitTicker = { tag: "Free", bar: "Ebook + 2 prompts" };
const getKitFaq = { q: "How do I get the kit?", a: "Tap the button and sign in to Whop. The ebook and both prompts are in your Whop account right after." };
const termsKitSentence = "The Facebook Marketplace Muse Control Kit is free. Access and delivery run through Whop.";
// The paid kit's copy, gone everywhere now that the kit is free.
const paidKitCopy = [[/\$\s?27\b/g, '"$27"'], [/\bone[\s-]time\b/gi, '"one time"'], [/\$\s?\d[\d,.]*/g, "a price amount"]];
// What the price ticker shows for a tool: the free kit word for word, any other tool from tools.js.
const tickerFor = (tool) => tool.slug === "musekit" ? kitTicker : tool.billing ? { tag: tool.billing, bar: tool.price } : { tag: tool.price, bar: tool.priceDetail };
// The message (Noor's brief v2): the exact headline, the pain line right under it, the automation named,
// and what stays with the seller right next to it.
const briefPainLine = "Posting is the hard part of selling on Marketplace.";
const briefAutomation = "It automates the busywork. On the automatic setup, once Muse knows an item, it answers the questions buyers ask most by itself. Offers and pickup times come to you ready to answer.";
const briefSellerKeeps = ["Every listing", "Every agreed price", "Every pickup time"];
// What you get: the ebook (one PDF, about 34 pages) and the two plain-text setup prompts.
const goLiveKitPieces = [
  { name: /^(The )?Facebook Marketplace Muse Control Kit ebook$/i, detail: /^One PDF, about 34 pages\.?$/i },
  { name: /^Prompt 1 - Ask me first$/, detail: /plain-text setup prompt/i },
  { name: /^Prompt 2 - Automatic$/, detail: /plain-text setup prompt/i },
];
// Murad's FAQ answers, by question.
const goLiveFaq = {
  "Do I need Muse?": [/^Yes\b/, /Facebook account that can sell on Marketplace/i],
  "Will Muse post or message buyers without my approval?": [
    /Muse never posts a listing or agrees to a price or pickup time without your yes/i,
    /Ask me first, every reply waits for you/i,
    /Automatic, Muse answers common buyer questions by itself once it knows an item/i,
  ],
  "Which setup should I pick?": [/New to Muse\? Pick Ask me first/i, /fewer replies to handle\? Pick Automatic/i],
  "Does this guarantee sales?": [/^No\b/],
  [getKitFaq.q]: [new RegExp(`^${getKitFaq.a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`)],
};
// Sentences that say Muse acts on its own. Only the Automatic setup does; Ask me first never does.
const actsAlone = /\b(by itself|on its own|by themselves|automatically)\b/i;
// The brief's copy rules. "guarantee" is allowed only where the brief itself asks for it.
const bannedCopy = [
  [/\bguaranteed\b/i, '"guaranteed"'],
  [/\bproven\b/i, '"proven"'],
  [/battle[-\s]?tested/i, '"battle-tested"'],
  [/\bverified\b/i, '"verified"'],
  [/fully[-\s]?automated/i, '"fully automated"'],
  [/draft[-\s]?only/i, '"draft-only"'],
  [/you hit send yourself/i, '"you hit send yourself"'],
  [/hands[-\s]?free/i, '"hands-free"'],
  [/on autopilot/i, '"on autopilot"'],
  [/set it and forget it/i, '"set it and forget it"'],
  [/(won['’]t|never|don['’]t|not) (know|tell|notice|realize|realise|see)[^.]{0,40}\b(AI|bot|Muse)\b/i, "hints buyers won't know it's AI"],
  [/most popular/i, '"Most Popular"'],
  [/\blimited\b/i, '"limited"'],
  [/count\s?down/i, "countdown"],
  [/\bspots? (left|remaining)\b/i, "scarcity"],
  [/\bonly \d+ (left|remaining)\b/i, "scarcity"],
  [/\bbonus(es)?\b/i, "bonuses"],
  [/\bworth \$|\bvalued? at\b|\btotal value\b/i, "value totals"],
  [/\b(earn|make) (\$|money|more money|extra money)/i, "income promise"],
];
const allowedGuaranteeCopy = [/doesn['’]t guarantee sales/gi, /does this guarantee sales\?/gi];
// The free setups (/steps) name one thing by Google's own term: "verified Business Profile" (steps.js, the reviews
// setup, live since Nov 27). That exact phrase is not a "verified" claim about the kit; the word stays banned
// everywhere else.
const allowedSetupCopy = [/\bmore than one verified Business Profile\b/g];
// Server-side redirects in server/index.mjs (the old shop, retiredPagePaths and the kit aliases); no public
// page may link to one.
const retiredPagePaths = [
  /^\/(store|kit|live-builds|operator-toolkit|operator-arsenal|start|members|60|live|free|day|downloads|musekit|muse-kit)\/?$/i,
  /^\/tools\/(muse|muse-kit)\/?$/i,
  /^\/store\/[^/]+\/?$/,
  /^\/free\/[^/]+\/?$/,
  /^\/members\/module\/[^/]+\/?$/,
  /^\/day\/[^/]+\/?$/,
  /^\/downloads\/[^/]+$/,
];
// Cross-origin hosts the page may load: none, unless the owner has set the YouTube sales video.
const allowedCrossOrigin = museKit.salesVideoYouTubeId
  ? [/(^|\.)youtube-nocookie\.com$/, /(^|\.)youtube\.com$/, /(^|\.)ytimg\.com$/, /(^|\.)googlevideo\.com$/, /(^|\.)ggpht\.com$/, /(^|\.)google\.com$/, /(^|\.)gstatic\.com$/, /(^|\.)doubleclick\.net$/]
  : [];

const mockAuth = `
let listener;
const session = { access_token: "sales-test-token", user: { id: "test-user", email: "buyer@example.com" } };
const current = () => localStorage.getItem("sp-test-auth") ? session : null;
export const isSupabaseConfigured = () => true;
export const getSupabaseClient = () => ({auth: {
  getSession: async () => ({data: {session: current()}}),
  onAuthStateChange: (fn) => { listener = fn; return {data:{subscription:{unsubscribe(){}}}}; },
  signInWithPassword: async () => {localStorage.setItem("sp-test-auth","yes"); listener?.("SIGNED_IN",session); return {data:{session},error:null};},
  signUp: async () => ({data: {session: null}, error: null}),
  signInWithOtp: async () => ({error: null}),
  signOut: async () => {localStorage.removeItem("sp-test-auth");listener?.("SIGNED_OUT",null);return {error:null};}
}});
`;

let adminAllowed = false;
const requests = [];
const consoleErrors = [];
const pageErrors = [];
const results = [];

const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
const context = await browser.newContext({ viewport: phone });
await context.route("**/*", async (route) => {
  const request = route.request();
  const url = new URL(request.url());
  const sameOrigin = url.origin === new URL(base).origin;
  requests.push({ url: url.href, path: url.pathname, sameOrigin, host: url.hostname, method: request.method(), page: pageUrl() });
  if (!sameOrigin) return allowedCrossOrigin.some((host) => host.test(url.hostname)) ? route.continue() : route.abort();
  if (url.pathname === "/src/lib/supabase.js") return route.fulfill({ contentType: "application/javascript", body: mockAuth });
  if (!url.pathname.startsWith("/api/")) return route.continue();
  if (url.pathname === "/api/admin/session") {
    if (request.headers().authorization !== "Bearer sales-test-token") return route.fulfill({ status: 401, json: { error: "missing_bearer_token" } });
    return route.fulfill(adminAllowed ? { json: { ok: true, admin: { email: "owner@example.com" } } } : { status: 403, json: { error: "admin_email_not_allowed" } });
  }
  if (url.pathname === "/api/followers/live" && request.method() === "GET") {
    return route.fulfill({ json: followersDown ? { ok: false, error: "not_configured" } : liveFollowers });
  }
  return route.fulfill({ json: {} });
});
const page = await context.newPage();
page.setDefaultTimeout(10_000);
page.on("pageerror", (error) => pageErrors.push({ message: error.message, page: pageUrl() }));
page.on("console", (message) => { if (message.type() === "error") consoleErrors.push({ text: message.text(), page: pageUrl() }); });
function pageUrl() { try { return page ? new URL(page.url()).pathname + new URL(page.url()).search : ""; } catch { return ""; } }

// ---------- harness ----------
async function check(name, fn) {
  try {
    await fn();
    results.push({ name, result: "PASS" });
    console.log(`PASS: ${name}`);
  } catch (error) {
    results.push({ name, result: "FAIL", error: error.message });
    console.log(`FAIL: ${name}\n      ${String(error.message).split("\n").join("\n      ")}`);
  }
}
function none(list, label) {
  assert(list.length === 0, `${label}: ${JSON.stringify(list, null, 1).slice(0, 1500)}`);
}
const mark = () => ({ r: requests.length, c: consoleErrors.length, p: pageErrors.length });
const since = (m) => ({ requests: requests.slice(m.r), consoleErrors: consoleErrors.slice(m.c), pageErrors: pageErrors.slice(m.p) });
const norm = (text) => String(text || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();

async function visit(route, { settle = 0 } = {}) {
  await page.goto(`${base}${route}`, { waitUntil: "networkidle" });
  await page.locator("main").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (settle) await page.waitForTimeout(settle);
}
async function setViewport(viewport) { await page.setViewportSize(viewport); }
async function screenshot(name) { await page.screenshot({ path: path.join(output, `${name}.png`), fullPage: true }); }

// Layout audit of the current page. Opens every <details> first so FAQ answers are measured too.
async function auditLayout(label, { tapTargets = false } = {}) {
  const result = await page.evaluate(() => {
    for (const details of document.querySelectorAll("details")) details.open = true;
    const vw = window.innerWidth;
    const box = (el) => el.getBoundingClientRect();
    const describe = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : ""} "${(el.textContent || el.getAttribute("aria-label") || "").trim().slice(0, 40)}"`;
    const rendered = (el) => { const b = box(el); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== "hidden"; };

    const clipped = [];
    for (const el of document.querySelectorAll("h1,h2,h3,h4,h5,h6,a,button,summary,.mx-btn,[data-checkout-link],.sp-price-amount")) {
      if (!rendered(el)) continue;
      const style = getComputedStyle(el);
      const b = box(el);
      if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) clipped.push(`${describe(el)} scrollWidth ${el.scrollWidth} > ${el.clientWidth}`);
      if (/(hidden|clip)/.test(style.overflowY + style.overflow) && el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 1) clipped.push(`${describe(el)} scrollHeight ${el.scrollHeight} > ${el.clientHeight}`);
      if (style.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth) clipped.push(`${describe(el)} ellipsis`);
      if (!el.closest(".mx-skip") && (b.left < -1 || b.right > vw + 1)) clipped.push(`${describe(el)} outside the viewport (${Math.round(b.left)}..${Math.round(b.right)} of ${vw})`);
    }

    // Screen-reader-only text (.mx-sr and the like) sits in a 1px clipped box, so none of it is seen wherever its
    // letters run. It is left out of the viewport check only while it is really hidden that way, and every .mx-sr
    // element must be (shownSrText below).
    const srHidden = (el) => { const b = box(el); const s = getComputedStyle(el); return b.width <= 1 && b.height <= 1 && /(hidden|clip)/.test(s.overflowX + s.overflowY); };
    const clippedAway = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) if (srHidden(n)) return true; return false; };
    const shownSrText = [...document.querySelectorAll(".mx-sr")].filter((el) => el.textContent.trim() && getComputedStyle(el).display !== "none" && !srHidden(el)).map(describe);
    const smallText = [];
    const offscreenText = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.textContent.trim()) continue;
      const parent = node.parentElement;
      if (!parent || parent.closest("script,style,noscript,template")) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
      if (!rects.length || getComputedStyle(parent).visibility === "hidden") continue;
      const size = parseFloat(getComputedStyle(parent).fontSize);
      if (size < 12) smallText.push(`${size}px ${describe(parent)}`);
      if (!parent.closest(".mx-skip") && !clippedAway(parent) && rects.some((r) => r.left < -1 || r.right > vw + 1)) offscreenText.push(describe(parent));
    }

    const smallTargets = [];
    for (const el of document.querySelectorAll("a[href],button,summary,input,select,textarea,[role=button],[tabindex]:not([tabindex='-1'])")) {
      if (!rendered(el)) continue;
      // Links inside a sentence are exempt (WCAG 2.5.8): the email address in the legal text, the Backbone Solutions credit.
      if (el.tagName === "A" && getComputedStyle(el).display === "inline" && el.closest("p")) continue;
      const b = box(el);
      if (b.width < 44 - 0.01 || b.height < 44 - 0.01) smallTargets.push(`${describe(el)} ${Math.round(b.width * 10) / 10}x${Math.round(b.height * 10) / 10}`);
    }

    return {
      viewport: vw,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      brokenImages: [...document.images].filter((img) => !img.complete || img.naturalWidth === 0).map((img) => img.src),
      clipped, smallText, offscreenText, smallTargets, shownSrText,
    };
  });
  none(result.shownSrText, `${label}: screen-reader-only text showing on screen`);
  assert(result.scrollWidth <= result.viewport && result.bodyScrollWidth <= result.viewport, `${label}: horizontal overflow (document ${result.scrollWidth}px, body ${result.bodyScrollWidth}px, viewport ${result.viewport}px)`);
  none(result.brokenImages, `${label}: broken images`);
  none(result.clipped, `${label}: clipped heading or button text`);
  none(result.offscreenText, `${label}: text outside the viewport`);
  none(result.smallText, `${label}: text under 12px`);
  if (tapTargets) none(result.smallTargets, `${label}: tap targets under 44x44`);
}

async function videoRatio() {
  return page.evaluate(() => {
    const video = document.querySelector("main .sp-video");
    if (!video) return null;
    const b = video.getBoundingClientRect();
    return b.width / b.height;
  });
}

// Everything a link needs to be classified, in document order.
async function linkInventory() {
  return page.evaluate(() => [...document.querySelectorAll("a")].map((a, index) => {
    const b = a.getBoundingClientRect();
    const siteHeader = [...document.querySelectorAll("header")].find((h) => !h.closest("main"));
    return {
      index,
      text: (a.textContent || "").replace(/\s+/g, " ").trim(),
      href: a.getAttribute("href"),
      checkout: a.hasAttribute("data-checkout-link"),
      inSiteHeader: Boolean(siteHeader && siteHeader.contains(a)),
      inMain: Boolean(a.closest("main")),
      inFooter: Boolean(a.closest("footer") && !a.closest("main")),
      section: a.closest("main > section")?.id ?? null,
      top: b.top + window.scrollY, bottom: b.bottom + window.scrollY, viewportTop: b.top, viewportBottom: b.bottom, width: b.width, height: b.height,
    };
  }));
}
const isBuyLink = (link) => link.checkout || link.href === checkoutHref || /get the (free )?kit|buy|checkout/i.test(link.text) || /whop\.com|checkout\.stripe|buy\.stripe/i.test(link.href || "");

async function chromeHtml() {
  return page.evaluate(() => {
    const header = [...document.querySelectorAll("header")].filter((h) => !h.closest("main"));
    const footer = [...document.querySelectorAll("footer")].filter((f) => !f.closest("main"));
    return { headers: header.length, footers: footer.length, header: header[0]?.outerHTML || "", footer: footer[0]?.outerHTML || "", skip: document.querySelector(".mx-skip")?.outerHTML || "" };
  });
}

// Visible copy of the page: title, description, all text with every <details> opened, alt and aria labels.
async function visibleCopy() {
  return page.evaluate(() => {
    const wasOpen = [...document.querySelectorAll("details")].map((details) => { const open = details.open; details.open = true; return [details, open]; });
    const attributes = [...document.querySelectorAll("[alt],[aria-label],[title],[placeholder]")].flatMap((el) => [el.getAttribute("alt"), el.getAttribute("aria-label"), el.getAttribute("title"), el.getAttribute("placeholder")]).filter(Boolean);
    const text = [document.title, document.querySelector('meta[name="description"]')?.content || "", document.body.innerText, ...attributes].join("\n");
    for (const [details, open] of wasOpen) details.open = open;
    return text;
  });
}

// Go-live: nothing on a public page is a placeholder. No data-placeholder attribute, no placeholder class,
// no visible text (or alt, aria-label, title, head copy) matching /placeholder/i, no "#placeholder" link.
async function placeholderAudit(label) {
  const found = await page.evaluate(() => [
    ...[...document.querySelectorAll("[data-placeholder]")].map((el) => `[data-placeholder="${el.getAttribute("data-placeholder")}"] ${el.outerHTML.slice(0, 80)}`),
    ...[...document.querySelectorAll("[class*='placeholder' i], [id*='placeholder' i]")].map((el) => `placeholder class or id: ${el.outerHTML.slice(0, 80)}`),
    ...[...document.querySelectorAll("a[href*='placeholder' i]")].map((a) => `placeholder link: ${a.getAttribute("href")}`),
  ]);
  const copy = await visibleCopy();
  for (const match of copy.matchAll(/.{0,40}placeholder.{0,40}/gi)) found.push(`visible text: "${match[0].trim()}"`);
  none(found, `${label}: placeholders`);
}

// The kit is free: no "$27", no "one time" and no price amount in the visible text (every <details> open, alt and
// aria labels), any text in the body (hidden text too), the title, or any meta tag (description, og and twitter).
async function paidCopyAudit(label) {
  const pageText = await page.evaluate(() => {
    const nodes = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) if (!walker.currentNode.parentElement?.closest("script,style,noscript,template")) nodes.push(walker.currentNode.textContent);
    return [
      `title: ${document.title}`,
      ...[...document.querySelectorAll("meta[content]")].map((meta) => `${meta.getAttribute("name") || meta.getAttribute("property") || "meta"}: ${meta.getAttribute("content")}`),
      `body text: ${nodes.join(" ")}`,
    ].join("\n");
  });
  const text = `${await visibleCopy()}\n${pageText}`;
  const found = [...new Set(paidKitCopy.flatMap(([pattern, name]) => [...text.matchAll(new RegExp(`.{0,30}(?:${pattern.source}).{0,30}`, pattern.flags))].map((m) => `${name}: "${m[0].trim()}"`)))];
  none(found, `${label}: paid-kit copy ("$27", "one time" or a price) on a page of the free kit`);
}

// Only the Automatic setup answers buyers by itself. Every visible sentence that says Muse acts on its own
// must be about Automatic (in the sentence itself, or in the setup card, FAQ answer or block it sits in)
// and never about Ask me first.
async function actsAloneViolations() {
  return page.evaluate((source) => {
    const pattern = new RegExp(source, "i");
    const wasOpen = [...document.querySelectorAll("details")].map((details) => { const open = details.open; details.open = true; return [details, open]; });
    const t = (s) => (s || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
    const hits = [];
    for (const el of document.querySelectorAll("main p, main li, main h1, main h2, main h3, footer p, footer li")) {
      for (const sentence of t(el.innerText || el.textContent).split(/(?<=[.!?])\s+/)) {
        if (!pattern.test(sentence) || !/\b(Muse|buyers?|answers?|repl(y|ies))\b/i.test(sentence)) continue;
        const block = el.closest("article, details, .sp-split-part, li") || el;
        const about = /\bautomatic\b/i.test(sentence) ? sentence : t(block.querySelector("h3, h4, summary")?.textContent || block.textContent);
        if (/ask me first/i.test(sentence) || !/\bautomatic\b/i.test(about)) hits.push(sentence);
      }
    }
    for (const [details, open] of wasOpen) details.open = open;
    return hits;
  }, actsAlone.source);
}

try {
  // ---------- data contracts (museKit.js against the brief) ----------
  await check("museKit.js: the two setups match the brief word for word", async () => {
    assert.deepEqual(setups.map(({ name, text }) => ({ name, text })), briefSetups);
  });
  await check(`museKit.js: one offer, free (price "${kitPrice}", priceCents 0, billing null), checkout is still exactly the Whop link ${whopCheckoutUrl}`, async () => {
    assert.equal(museKit.price, kitPrice, `museKit.price is "${kitPrice}"`);
    assert.equal(museKit.priceCents, 0, "museKit.priceCents is 0");
    assert.equal(museKit.billing, null, "a free kit has no billing cadence (museKit.billing is null)");
    assert.equal(museKit.checkoutUrl, whopCheckoutUrl, "museKit.checkoutUrl is the go-live Whop checkout");
    const url = new URL(museKit.checkoutUrl);
    assert.equal(url.protocol, "https:");
    assert.equal(url.hostname, "whop.com", "Checkout must be the Whop link");
    assert.equal(checkoutHref, museKit.checkoutUrl, "every buy button uses museKit.checkoutUrl");
    assert.equal(checkoutIsPlaceholder, false, "the checkout link is not a placeholder");
  });
  await check(`tools.js and siteMetadata.js: the kit is "${kitPrice}" with no billing ("${kitTicker.tag} | ${kitTicker.bar}"), its description ends "${kitDescriptionEnd}" with no "$27" or "one time"`, async () => {
    const kitTool = tools.find((tool) => tool.slug === "musekit");
    assert(kitTool, "tools.js lists the kit");
    assert.equal(kitTool.price, kitPrice, "the kit's tools.js price");
    assert.equal(kitTool.billing, null, "the kit's tools.js billing is null");
    assert.equal(kitTool.priceDetail, kitTicker.bar, "the kit's tools.js price detail");
    const description = publicPageMetadata[KIT].description;
    assert(description.startsWith(`${salesH1} `), `the kit description starts with the headline: "${description}"`);
    assert(description.endsWith(` ${kitDescriptionEnd}`), `the kit description ends "${kitDescriptionEnd}": "${description}"`);
    none(paidKitCopy.flatMap(([pattern, name]) => (description.match(pattern) || []).map((m) => `${name}: "${m}"`)), "paid-kit copy in the kit description");
  });
  await check("museKit.js: the message as in the brief (exact headline, pain line, automation text, what stays with you)", async () => {
    assert.equal(headline, salesH1, "headline, word for word");
    assert.equal(painLine, briefPainLine, "pain line, word for word");
    assert.equal(automationText, briefAutomation, "automation text unchanged");
    assert.deepEqual(sellerKeeps, briefSellerKeeps, "what stays with you: every listing, every agreed price, every pickup time");
  });
  await check("museKit.js: what you get is the real kit, 3 pieces as {name, detail} (the ebook and the two setup prompts)", async () => {
    assert.equal(kitPieces.length, goLiveKitPieces.length, "3 kit pieces");
    kitPieces.forEach((piece, index) => {
      assert(piece && typeof piece === "object" && !Array.isArray(piece), `piece ${index + 1} is an object`);
      assert.deepEqual(Object.keys(piece).sort(), ["detail", "name"], `piece ${index + 1} has exactly {name, detail}`);
      assert(typeof piece.name === "string" && piece.name.trim(), `piece ${index + 1} has a name`);
      assert(typeof piece.detail === "string" && piece.detail.trim(), `piece ${index + 1} has a detail`);
      assert.match(piece.name, goLiveKitPieces[index].name, `piece ${index + 1} name`);
      assert.match(piece.detail, goLiveKitPieces[index].detail, `piece ${index + 1} detail`);
    });
  });
  await check("museKit.js: FAQ answers from Murad, every answer set, no check notes", async () => {
    for (const item of faq) {
      assert.deepEqual(Object.keys(item).sort(), ["a", "q"], `"${item.q}" has only a question and an answer (no check note)`);
      assert(typeof item.a === "string" && item.a.trim(), `"${item.q}" has an answer`);
      assert(!/placeholder|^check\b|\bconfirm\b|\bTBD\b|\bTODO\b/i.test(item.a), `"${item.q}" answer is final: ${item.a}`);
    }
    for (const [question, patterns] of Object.entries(goLiveFaq)) {
      const item = faq.find((entry) => entry.q === question);
      assert(item, `FAQ has "${question}"`);
      for (const pattern of patterns) assert.match(item.a, pattern, `"${question}" answer`);
    }
    assert.deepEqual(faq.find((entry) => /how do i get the kit/i.test(entry.q)), getKitFaq, `"${getKitFaq.q}" is asked and answered word for word`);
    none(faq.filter((entry) => /\b(pay|paid|payment)\b|\$\s?\d|\bone[\s-]time\b/i.test(`${entry.q} ${entry.a}`)).map((entry) => entry.q), "FAQ items that still talk about paying for the free kit");
  });
  await check("museKit.js: no placeholder left; story, refund terms and video stay off the page until set", async () => {
    const copy = JSON.stringify({ museKit, checkoutHref, headline, painLine, automationText, sellerKeeps, setups, kitPieces, faq, footerNotes });
    none(copy.match(/.{0,30}(placeholder|\bTODO\b|\bTBD\b).{0,30}/gi) || [], "placeholder text in museKit.js");
    for (const key of ["story", "refundTerms"]) assert(museKit[key] === null || (typeof museKit[key] === "string" && museKit[key].trim()), `museKit.${key} is null or real text`);
    assert(museKit.salesVideoYouTubeId === null || /^[A-Za-z0-9_-]{11}$/.test(museKit.salesVideoYouTubeId), "salesVideoYouTubeId is null or an 11-character YouTube ID");
  });

  // ---------- layouts ----------
  for (const viewport of viewports) {
    await setViewport(viewport);
    const label = `${viewport.width}x${viewport.height}`;
    await check(`${label} layout of ${KIT} (no overflow, no clipped text, no text under 12px${viewport.width === 390 ? ", tap targets 44x44" : ""}; 16:9 ${museKit.salesVideoYouTubeId ? "video" : "kit image"} in the video spot, buy button right under it, above the fold; kit piece names visible)`, async () => {
      await visit(KIT);
      if ([390, 1440].includes(viewport.width)) {
        await page.screenshot({ path: path.join(output, `${viewport.width}-kit-first-viewport.png`) });
        await screenshot(`${viewport.width}-kit`);
      }
      const ratio = await videoRatio();
      assert(ratio, "video spot missing");
      assert(Math.abs(ratio / (16 / 9) - 1) <= 0.01, `video spot is ${ratio.toFixed(4)}:1, not 16:9 within 1%`);
      const hero = await page.evaluate(() => {
        const section = document.querySelector("main > section");
        const spot = section?.querySelector(".sp-video");
        const img = spot?.querySelector("img");
        const buy = section?.querySelector("[data-checkout-link]");
        const box = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, width: b.width, height: b.height }; };
        return {
          spot: spot ? box(spot) : null,
          iframes: section?.querySelectorAll("iframe").length ?? 0,
          img: img ? { src: img.getAttribute("src"), alt: img.getAttribute("alt"), complete: img.complete, natural: img.naturalWidth / img.naturalHeight, ...box(img) } : null,
          buy: buy ? { ...box(buy), afterSpot: Boolean(spot && (spot.compareDocumentPosition(buy) & Node.DOCUMENT_POSITION_FOLLOWING)) } : null,
          kitImages: document.querySelectorAll("#kit img").length,
          scrollY: window.scrollY,
          innerHeight: window.innerHeight,
        };
      });
      assert(hero.spot, "the hero has no 16:9 video spot");
      if (museKit.salesVideoYouTubeId) {
        assert.equal(hero.iframes, 1, "the hero shows the sales video");
        assert.equal(hero.kitImages, 1, "the kit image moves to What you get once the video exists");
      } else {
        assert.equal(hero.iframes, 0, "no video embed while salesVideoYouTubeId is null");
        assert(hero.img, "the hero's 16:9 spot shows the kit image while there is no video");
        assert.equal(hero.img.src, "/images/muse-control-kit.png");
        assert(hero.img.alt && hero.img.alt.includes(museKit.name), `kit image alt names the kit: "${hero.img.alt}"`);
        assert(hero.img.complete && Number.isFinite(hero.img.natural), "kit image loaded");
        assert(Math.abs(hero.img.natural / (16 / 9) - 1) <= 0.01, `kit image file is not 16:9 (${hero.img.natural.toFixed(4)})`);
        assert(Math.abs(hero.img.width / hero.img.height / (16 / 9) - 1) <= 0.01, `kit image is not shown at 16:9 (${hero.img.width}x${hero.img.height})`);
        assert(hero.img.left >= hero.spot.left - 1 && hero.img.right <= hero.spot.right + 1 && hero.img.top >= hero.spot.top - 1 && hero.img.bottom <= hero.spot.bottom + 1, "kit image fills the video spot");
        assert(hero.img.width >= hero.spot.width - 4 && hero.img.height >= hero.spot.height - 4, `kit image fills the video spot (${Math.round(hero.img.width)}x${Math.round(hero.img.height)} in ${Math.round(hero.spot.width)}x${Math.round(hero.spot.height)})`);
        assert.equal(hero.kitImages, 0, "the kit image is shown once, in the hero");
      }
      assert(hero.buy && hero.buy.afterSpot, "the hero buy button comes after the video spot");
      assert(hero.buy.top >= hero.spot.bottom - 1 && hero.buy.top - hero.spot.bottom <= 48, `hero buy button is not right under the video spot (spot bottom ${Math.round(hero.spot.bottom)}, button top ${Math.round(hero.buy.top)})`);
      const buyCenter = (hero.buy.left + hero.buy.right) / 2;
      assert(buyCenter >= hero.spot.left && buyCenter <= hero.spot.right, `hero buy button sits under the video spot (spot ${Math.round(hero.spot.left)}..${Math.round(hero.spot.right)}, button ${Math.round(hero.buy.left)}..${Math.round(hero.buy.right)})`);
      assert.equal(hero.scrollY, 0);
      assert(hero.buy.top >= 0 && hero.buy.bottom <= hero.innerHeight, `hero buy button is not fully above the fold (${Math.round(hero.buy.top)}..${Math.round(hero.buy.bottom)} of ${hero.innerHeight})`);
      const names = page.locator("#kit .sp-piece-name");
      assert.equal(await names.count(), kitPieces.length, "one name per kit piece");
      for (let index = 0; index < kitPieces.length; index += 1) assert.equal(await names.nth(index).isVisible(), true, `"${kitPieces[index].name}" visible`);
      await auditLayout(`${label} ${KIT}`, { tapTargets: viewport.width === 390 });
    });
    for (const { route } of sitePages) {
      await check(`${label} layout of ${route}${viewport.width === 390 ? " (tap targets 44x44)" : ""}`, async () => {
        await visit(route);
        if ([390, 1440].includes(viewport.width)) await screenshot(`${viewport.width}-${route === "/" ? "home" : route.slice(1)}`);
        await auditLayout(`${label} ${route}`, { tapTargets: viewport.width === 390 });
      });
    }
  }

  // ---------- the sales page (/tools/musekit) at phone width ----------
  await setViewport(phone);
  const kitMark = mark();
  await visit(KIT, { settle: 1500 });
  const kit = since(kitMark);

  await check(`${KIT}: one <main>, one <h1> with the result headline`, async () => {
    const counts = await page.evaluate(() => ({ mains: document.querySelectorAll("main").length, h1s: [...document.querySelectorAll("h1")].map((h) => h.textContent.replace(/\s+/g, " ").trim()) }));
    assert.equal(counts.mains, 1, "exactly one <main>");
    assert.deepEqual(counts.h1s, [salesH1], "exactly one <h1>");
    assert.equal(await page.title(), publicPageMetadata[KIT].title);
    assert.equal(await page.getAttribute('link[rel="canonical"]', "href"), `https://aiwithmurda.com${KIT}`);
    assert.equal(await page.getAttribute('meta[property="og:image"]', "content"), "https://aiwithmurda.com/og-muse-kit-free.png");
  });

  await check(`${KIT}: the meta, og and twitter descriptions are the kit description, ending "${kitDescriptionEnd}"`, async () => {
    const descriptions = await page.evaluate(() => Object.fromEntries(['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]'].map((selector) => [selector, [...document.querySelectorAll(selector)].map((meta) => meta.getAttribute("content"))])));
    for (const [selector, values] of Object.entries(descriptions)) {
      assert.deepEqual(values, [publicPageMetadata[KIT].description], `${selector} is the kit description`);
      assert(values[0].endsWith(` ${kitDescriptionEnd}`), `${selector} ends "${kitDescriptionEnd}": "${values[0]}"`);
    }
  });

  await check(`${KIT}: sections in the brief's order (hero, problem, fit, kit, how, setups, ${museKit.story ? "story, " : ""}price, ${museKit.refundTerms ? "refunds, " : ""}faq); ${[!museKit.story && "story", !museKit.refundTerms && "refunds"].filter(Boolean).join(" and ") || "nothing"} left out while unset`, async () => {
    const sections = await page.evaluate(() => [...document.querySelectorAll("main > section")].map((section) => {
      const video = section.querySelector(".sp-video");
      const h1 = section.querySelector("h1");
      const buy = section.querySelector("[data-checkout-link]");
      const order = (a, b) => Boolean(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
      return {
        id: section.id,
        heading: (section.querySelector("h1, h2")?.textContent || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim(),
        text: section.textContent.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim(),
        h1: Boolean(h1), video: Boolean(video), buy: Boolean(buy),
        heroOrder: order(h1, video) && order(video, buy),
        steps: section.querySelectorAll("ol.sp-steps > li").length,
        details: section.querySelectorAll("details").length,
      };
    }));
    const expected = [
      ["", "hero: headline, video spot, button", (s) => s.heading === salesH1 && s.h1 && s.video && s.buy && s.heroOrder],
      ["problem", "the problem", (s) => /time/i.test(s.text) && /unposted|sit/i.test(s.text)],
      ["fit", "who it's for and not for", (s) => /who it's for/i.test(s.heading) && /who it's not for/i.test(s.text)],
      ["kit", "what you get", (s) => /what you get/i.test(s.heading) && kitPieces.every((piece) => s.text.includes(norm(piece.name)) && s.text.includes(norm(piece.detail)))],
      ["how", "how it works (3 or 4 steps)", (s) => /how it works/i.test(s.heading) && s.steps >= 3 && s.steps <= 4],
      ["setups", "which setup", (s) => /which setup/i.test(s.heading)],
      ...(museKit.story ? [["story", "my story", (s) => /my story/i.test(s.heading) && s.text.includes(norm(museKit.story))]] : []),
      ["price", "price", (s) => s.text.includes(kitPrice) && s.buy],
      ...(museKit.refundTerms ? [["refunds", "refunds", (s) => /refund|guarantee/i.test(s.heading) && s.text.includes(norm(museKit.refundTerms))]] : []),
      ["faq", "questions", (s) => /question/i.test(s.heading) && s.details > 0 && s.buy],
    ];
    assert.deepEqual(sections.map((s) => s.id), expected.map(([id]) => id), `section order (found ${sections.map((s) => s.id || s.heading).join(", ")})`);
    expected.forEach(([, name, test], index) => assert(test(sections[index]), `section ${index + 1} (id "${sections[index].id}", heading "${sections[index].heading}") does not meet the contract for "${name}"`));
    const leftOut = await page.evaluate(() => ({
      story: Boolean(document.querySelector("#story, #story-title")),
      refunds: Boolean(document.querySelector("#refunds, #refunds-title")),
      headings: [...document.querySelectorAll("main h2, main h3")].map((h) => h.textContent.trim()).filter((text) => /my story|refund/i.test(text)),
    }));
    if (!museKit.story) assert.equal(leftOut.story, false, "no story section while museKit.story is null");
    if (!museKit.refundTerms) assert.equal(leftOut.refunds, false, "no refunds section while museKit.refundTerms is null");
    if (!museKit.story && !museKit.refundTerms) none(leftOut.headings, "story or refund headings");
  });

  await check(`${KIT}: the message (exact headline, the pain line right under it, the automation text right next to what stays with you)`, async () => {
    const message = await page.evaluate(() => {
      const t = (el) => (el?.textContent || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
      const h1 = document.querySelector("main h1");
      const next = h1?.nextElementSibling;
      const split = document.querySelector("#problem .sp-split");
      return {
        h1: t(h1),
        next: { tag: next?.tagName || null, text: t(next) },
        parts: [...(split?.children || [])].map((part) => ({
          heading: t(part.querySelector("h3")),
          text: t(part.querySelector("p")),
          items: [...part.querySelectorAll("li")].map(t),
        })),
      };
    });
    assert.equal(message.h1, salesH1, "headline, word for word");
    assert.deepEqual(message.next, { tag: "P", text: briefPainLine }, "the pain line is the line right under the headline");
    assert.equal(message.parts.length, 2, "the automation and what stays with you sit side by side in one block");
    assert.equal(message.parts[0].heading, "What it automates");
    assert.equal(message.parts[0].text, briefAutomation, "automation text unchanged");
    assert.equal(message.parts[1].heading, "What stays with you");
    assert.deepEqual(message.parts[1].items, briefSellerKeeps, "what stays with you: every listing, every agreed price, every pickup time");
  });

  await check(`${KIT}: only the Automatic setup answers buyers by itself; Ask me first never does`, async () => {
    none(await actsAloneViolations(), "sentences saying Muse acts by itself outside the Automatic setup");
    const askFirst = await page.evaluate(() => document.querySelector("#setup-ask-first")?.closest("article")?.textContent.replace(/\s+/g, " ").trim() || "");
    assert(askFirst.includes("Nothing goes out until you say yes"), "Ask me first card says nothing goes out until you say yes");
    assert(!actsAlone.test(askFirst), `Ask me first card says Muse acts by itself: ${askFirst}`);
  });

  await check(`${KIT}: what you get lists the ${kitPieces.length} kit pieces from museKit.js, names and details visible`, async () => {
    const pieces = await page.evaluate(() => [...document.querySelectorAll("#kit ol > li")].map((li) => ({
      name: li.querySelector(".sp-piece-name")?.textContent.replace(/\s+/g, " ").trim() ?? null,
      detail: li.querySelector(".sp-piece-detail")?.textContent.replace(/\s+/g, " ").trim() ?? null,
    })));
    assert.deepEqual(pieces, kitPieces.map(({ name, detail }) => ({ name, detail })));
    for (const piece of kitPieces) {
      assert.equal(await page.locator("#kit .sp-piece-name", { hasText: piece.name }).isVisible(), true, `"${piece.name}" visible`);
      assert.equal(await page.locator("#kit .sp-piece-detail", { hasText: piece.detail }).first().isVisible(), true, `"${piece.detail}" visible`);
    }
  });

  await check(`${KIT}: no proof, testimonial, rating or customer-count section`, async () => {
    const found = await page.evaluate(() => {
      const hits = [];
      for (const el of document.querySelectorAll("main *")) {
        const marker = `${el.id} ${typeof el.className === "string" ? el.className : ""}`;
        if (/proof|testimonial|review|rating|stars?\b|logo-?wall/i.test(marker)) hits.push(`element ${el.tagName} ${marker.trim()}`);
      }
      for (const h of document.querySelectorAll("main h1, main h2, main h3")) if (/proof|testimonial|review|what (people|buyers|customers|sellers) (say|said)|results|rated|trusted by/i.test(h.textContent)) hits.push(`heading "${h.textContent.trim()}"`);
      if (document.querySelectorAll("main blockquote").length) hits.push("blockquote");
      const text = document.querySelector("main").innerText;
      if (/[★☆⭐]/.test(text)) hits.push("star characters");
      if (/\b\d+(\.\d+)?\s*(\/\s*5|out of 5|stars?)\b/i.test(text)) hits.push("rating");
      if (/\b\d[\d,.]*\s*k?\+?\s+(happy |real )?(customers|sellers|buyers|users|members|students|shops)\b/i.test(text)) hits.push("customer count");
      return hits;
    });
    none(found, "proof section");
  });

  await check(`${KIT}: every [data-checkout-link] href is exactly ${whopCheckoutUrl}; header ("${headerBuyLabel}"), hero, price and FAQ ("${buyLabel}") each have one`, async () => {
    const links = await linkInventory();
    const buy = links.filter(isBuyLink);
    assert(buy.length >= 4, `expected the header, hero, price and FAQ buy links, found ${buy.length}`);
    none(buy.filter((link) => link.href !== museKit.checkoutUrl || !link.checkout).map((link) => `${link.text} -> ${link.href}`), `buy links must all be <a data-checkout-link href="${museKit.checkoutUrl}">`);
    const checkout = await page.evaluate(() => [...document.querySelectorAll("[data-checkout-link]")].map((a) => ({
      tag: a.tagName,
      href: a.getAttribute("href"),
      resolved: a.href,
      where: a.closest("main") ? a.closest("main > section")?.id ?? "?" : a.closest("header") ? "header" : "?",
      text: a.textContent.replace(/\s+/g, " ").trim(),
    })));
    assert(checkout.length >= 4, `found ${checkout.length} [data-checkout-link] elements`);
    none(checkout.filter((link) => link.tag !== "A" || link.href !== whopCheckoutUrl || link.href !== museKit.checkoutUrl || link.resolved !== whopCheckoutUrl).map((link) => `${link.where}: <${link.tag.toLowerCase()} href="${link.href}">`), `[data-checkout-link] must be <a href="${whopCheckoutUrl}">`);
    for (const where of ["header", "", "price", "faq"]) assert(checkout.some((link) => link.where === where), `no buy button in the ${where || "hero"}`);
    // The free kit's labels, word for word: the header button stays "Get the kit"; the page buttons say "Get the free kit".
    assert.deepEqual(checkout.map(({ where, text }) => ({ where: where || "hero", text })), [
      { where: "header", text: headerBuyLabel },
      { where: "hero", text: buyLabel },
      { where: "price", text: buyLabel },
      { where: "faq", text: buyLabel },
    ], "buy buttons and their labels, in page order");
    none(links.filter((link) => /^#|placeholder/i.test(link.href || "") && link.href !== "#main-content").map((link) => `"${link.text}" -> ${link.href}`), "placeholder or in-page links");
  });

  await check(`${KIT}: a buy button above the fold at 390x844, right under the ${museKit.salesVideoYouTubeId ? "video" : "kit image in the 16:9 video spot"}`, async () => {
    const links = await linkInventory();
    const hero = links.filter((link) => isBuyLink(link) && link.inMain && link.section === "");
    assert(hero.length >= 1, "no buy link in the hero section");
    const video = await page.evaluate(() => { const b = document.querySelector("main .sp-video").getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; });
    const first = hero[0];
    assert(first.viewportTop >= 0 && first.viewportBottom <= phone.height, `hero buy link is not fully above the fold (${Math.round(first.viewportTop)}..${Math.round(first.viewportBottom)} of ${phone.height})`);
    assert(first.viewportTop >= video.bottom - 1 && first.viewportTop - video.bottom <= 48, `hero buy link is not right under the video (video bottom ${Math.round(video.bottom)}, button top ${Math.round(first.viewportTop)})`);
  });

  await check(`${KIT}: a buy link in the price section and one after the last FAQ answer`, async () => {
    const links = await linkInventory();
    assert(links.some((link) => isBuyLink(link) && link.section === "price"), "no buy link in the price section");
    // Measured with the last answer closed and open: the buy button sits under the last answer either way.
    const afterLastAnswer = await page.evaluate(() => {
      const all = [...document.querySelectorAll("main details")];
      const last = all.at(-1);
      if (!last) return { closed: false, open: false, detailsAfter: 0 };
      const under = () => [...document.querySelectorAll("main [data-checkout-link]")].some((a) => (last.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) && a.closest("main > section") === last.closest("main > section") && a.getBoundingClientRect().top >= last.getBoundingClientRect().bottom);
      const closed = under();
      last.open = true;
      const answer = last.querySelector(".sp-faq-a");
      const open = under() && Boolean(answer) && [...document.querySelectorAll("#faq [data-checkout-link]")].some((a) => a.getBoundingClientRect().top >= answer.getBoundingClientRect().bottom);
      last.open = false;
      const buy = [...document.querySelectorAll("#faq [data-checkout-link]")].at(-1);
      const detailsAfter = buy ? all.filter((d) => buy.compareDocumentPosition(d) & Node.DOCUMENT_POSITION_FOLLOWING).length : 0;
      return { closed, open, detailsAfter };
    });
    assert(afterLastAnswer.closed, "no buy link under the last FAQ question");
    assert(afterLastAnswer.open, "no buy link under the last FAQ answer once it is open");
    assert.equal(afterLastAnswer.detailsAfter, 0, "no FAQ item after the FAQ buy button");
  });

  await check(`${KIT}: header has the logo link and one buy link, no other navigation`, async () => {
    const header = await page.evaluate(() => {
      const headers = [...document.querySelectorAll("header")].filter((h) => !h.closest("main"));
      const h = headers[0];
      return {
        count: headers.length,
        links: h ? [...h.querySelectorAll("a")].map((a) => ({ href: a.getAttribute("href"), text: a.textContent.replace(/\s+/g, " ").trim(), checkout: a.hasAttribute("data-checkout-link"), label: a.getAttribute("aria-label") })) : [],
        other: h ? [...h.querySelectorAll("nav, button, summary, input, select, [role=navigation], [role=menu], [role=button]")].map((el) => el.outerHTML.slice(0, 80)) : [],
      };
    });
    assert.equal(header.count, 1, "one site header");
    assert.equal(header.links.length, 2, `header links: ${JSON.stringify(header.links)}`);
    const [logo, buy] = header.links;
    assert.equal(logo.href, "/", "the first header link is the logo, linking home");
    assert.match(`${logo.label} ${logo.text}`, /murda/i);
    assert(buy.checkout && buy.href === checkoutHref, "the second header link is the buy link");
    assert.equal(buy.text, headerBuyLabel, `the header buy link still says "${headerBuyLabel}"`);
    none(header.other, "header navigation");
  });

  await check(`${KIT}: the kit is free: the price card shows "${kitPrice}" with no billing line, the line under the hero button reads "${heroBuyMeta}"; no "$27", no "one time", no price amount (text, title, meta, og, twitter)`, async () => {
    const shown = await page.evaluate(() => {
      const t = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
      const amount = document.querySelector("#price .sp-price-amount");
      const hero = document.querySelector("main > section");
      const row = hero?.querySelector(".sp-buy-row");
      const button = row?.querySelector("[data-checkout-link]");
      const meta = row ? [...row.querySelectorAll(".sp-buy-meta")] : [];
      return {
        amounts: [...document.querySelectorAll("#price .sp-price-amount")].length,
        amount: t(amount),
        parts: amount ? [...amount.children].map((el) => ({ className: el.className, text: t(el) })) : [],
        billing: document.querySelectorAll(".sp-price-billing").length,
        heroMeta: meta.map(t),
        heroMetaEverywhere: [...document.querySelectorAll(".sp-buy-meta")].length,
        metaAfterButton: Boolean(button && meta[0] && (button.compareDocumentPosition(meta[0]) & Node.DOCUMENT_POSITION_FOLLOWING)),
        metaUnderButton: Boolean(button && meta[0] && meta[0].getBoundingClientRect().top >= button.getBoundingClientRect().bottom - 1),
      };
    });
    assert.equal(shown.amounts, 1, "one price amount on the price card");
    assert.equal(shown.amount, kitPrice, `the price card reads "${kitPrice}"`);
    assert.deepEqual(shown.parts, [{ className: "mx-display", text: kitPrice }], "the price amount holds the price only");
    assert.equal(shown.billing, 0, "no billing element on the page (a free kit has no cadence)");
    assert.deepEqual(shown.heroMeta, [heroBuyMeta], `the line under the hero button reads "${heroBuyMeta}"`);
    assert.equal(shown.heroMetaEverywhere, 1, "the price line is only under the hero button");
    assert(shown.metaAfterButton && shown.metaUnderButton, "the price line sits under the hero button");
    await paidCopyAudit(KIT);
  });

  await check(`${KIT}: the two setup texts appear word for word as in museKit.js`, async () => {
    const shown = await page.evaluate(() => [...document.querySelectorAll("#setups article, #setups [class*='setup']")].map((el) => ({
      name: (el.querySelector("h3, h4")?.textContent || "").replace(/\s+/g, " ").trim(),
      text: [...el.querySelectorAll("p")].map((p) => p.textContent.replace(/\s+/g, " ").trim()),
    })));
    for (const setup of setups) {
      assert(shown.some((card) => card.name === setup.name && card.text.includes(setup.text)), `setup "${setup.name}" is not shown word for word`);
    }
  });

  await check(`${KIT}: FAQ closed on load, each answer opens on click and matches museKit.faq exactly (no check notes), required questions present`, async () => {
    await visit(KIT); // a fresh load: earlier checks open the answers to read them
    const items = page.locator("#faq details");
    const count = await items.count();
    assert.equal(count, faq.length, "one <details> per FAQ item");
    const openOnLoad = await page.evaluate(() => [...document.querySelectorAll("details")].filter((d) => d.open || d.hasAttribute("open")).length);
    assert.equal(openOnLoad, 0, "every <details> is closed on load");
    const questions = [];
    const answers = {};
    for (let index = 0; index < count; index += 1) {
      const item = items.nth(index);
      const summary = item.locator("summary");
      const question = norm(await summary.innerText());
      questions.push(question);
      const answer = item.locator(".sp-faq-a, summary ~ *").first();
      assert.equal(await answer.isVisible(), false, `"${question}" answer hidden before click`);
      await summary.click();
      assert.equal(await item.evaluate((d) => d.open), true, `"${question}" opens on click`);
      assert.equal(await answer.isVisible(), true, `"${question}" answer visible after click`);
      assert.equal(question, norm(faq[index].q), `question ${index + 1} is in museKit.faq order`);
      const expected = faq[index];
      const shown = await item.evaluate((d) => ({
        afterSummary: [...d.children].filter((el) => el.tagName !== "SUMMARY").map((el) => el.className),
        paragraphs: [...d.querySelectorAll(".sp-faq-a > *")].map((el) => ({ tag: el.tagName, className: el.className, text: el.textContent })),
      }));
      assert.deepEqual(shown.afterSummary, ["sp-faq-a"], `"${question}": one answer block after the question`);
      assert.deepEqual(shown.paragraphs.map((p) => p.tag), ["P"], `"${question}": the answer is one paragraph, no check note`);
      assert.equal(shown.paragraphs[0].className, "", `"${question}": the answer paragraph is not a note`);
      assert.equal(norm(shown.paragraphs[0].text), norm(expected.a), `"${question}" shows its museKit.faq answer word for word`);
      assert.equal(norm(await answer.innerText()), norm(expected.a), `"${question}" shows nothing but its answer`);
      answers[question] = norm(shown.paragraphs[0].text);
      await summary.click();
      assert.equal(await item.evaluate((d) => d.open), false, `"${question}" closes on a second click`);
    }
    assert.deepEqual(questions, faq.map((entry) => norm(entry.q)), "the FAQ shows every museKit.faq question in order");
    for (const question of requiredQuestions) assert(questions.includes(question), `required question missing: ${question}`);
    // The free kit (Nov 24): "How do I get the kit?" replaces "How do I get the kit after I pay?".
    assert(questions.includes(getKitFaq.q), `"${getKitFaq.q}" is asked on the page`);
    assert.equal(answers[getKitFaq.q], getKitFaq.a, `"${getKitFaq.q}" is answered word for word`);
    none(questions.filter((question) => /\b(pay|paid|payment)\b/i.test(question)), "FAQ questions about paying for the free kit");
    const guarantee = faq.find((entry) => entry.q === "Does this guarantee sales?");
    assert.match(guarantee.a || "", /^No\b/, '"Does this guarantee sales?" is answered no');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll("details")].filter((d) => d.open).length), 0, "every <details> closed again");
  });

  await check(`${KIT}: copy rules (no em or en dash, no banned words or phrases, no Most Popular, no countdown or limited)`, async () => {
    const copy = await visibleCopy();
    none([...copy.matchAll(/.{0,30}[—–].{0,30}/g)].map((m) => m[0]), "em or en dash");
    const hits = bannedCopy.flatMap(([pattern, name]) => (copy.match(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`)) || []).map((m) => `${name}: "${m}"`));
    none(hits, "banned copy");
    // "guarantee" may appear only in the FAQ question, the footer note and (once Murad sets them) his refund terms.
    const withoutAllowed = allowedGuaranteeCopy.reduce((text, allowed) => text.replace(allowed, ""), museKit.refundTerms ? copy.split(museKit.refundTerms).join("") : copy);
    none(withoutAllowed.match(/.{0,30}guarantee.{0,30}/gi) || [], '"guarantee" outside the FAQ question, the footer note and the refund terms');
    const timers = await page.evaluate(() => [...document.querySelectorAll("[class*='countdown' i], [id*='countdown' i], [class*='timer' i], [id*='timer' i], [class*='badge' i], [class*='ribbon' i]")].map((el) => el.outerHTML.slice(0, 80)));
    none(timers, "countdown, timer or badge elements");
    const footer = norm(await page.locator("footer").last().innerText());
    for (const note of footerNotes) assert(footer.includes(norm(note)), `footer note missing: ${note}`);
    assert(/doesn't guarantee sales/i.test(footer) && /differ by phone and country/i.test(footer) && /isn't made by or connected to Meta or Facebook/i.test(footer), "footer carries the brief's three notes");
  });

  await check(`${KIT}: no placeholders (no data-placeholder element, no placeholder class, no visible text matching /placeholder/i, no check notes)`, async () => {
    await placeholderAudit(KIT);
    const notes = await page.evaluate(() => {
      const wasOpen = [...document.querySelectorAll("details")].map((details) => { const open = details.open; details.open = true; return [details, open]; });
      const text = document.querySelector("main").innerText;
      for (const [details, open] of wasOpen) details.open = open;
      return [...text.matchAll(/.{0,30}(\b(check|confirm|tbd|todo)\b\s*:|\bgoes here\b).{0,30}/gi)].map((m) => m[0]);
    });
    none(notes, "check or to-do notes on the page");
  });

  await check(`${KIT}: no /api/ request, no cross-origin request, no console error, no page error`, async () => {
    none(kit.requests.filter((r) => r.path.startsWith("/api/")).map((r) => r.path), `/api/ requests from ${KIT}`);
    none(kit.requests.filter((r) => !r.sameOrigin && !allowedCrossOrigin.some((host) => host.test(r.host))).map((r) => r.url), `cross-origin requests from ${KIT}`);
    none(kit.consoleErrors.map((e) => e.text), `console errors on ${KIT}`);
    none(kit.pageErrors.map((e) => e.message), `page errors on ${KIT}`);
  });

  const kitLinks = await linkInventory();
  await check(`${KIT}: no link to a retired page; the footer is the short kit footer (notes, Terms, Privacy, Contact)`, async () => {
    none(kitLinks.filter((link) => link.href && link.href.startsWith("/") && retiredPagePaths.some((p) => p.test(link.href.split(/[?#]/)[0]))).map((link) => `"${link.text}" -> ${link.href}`), `${KIT}: links to retired pages`);
    const footerLinks = kitLinks.filter((link) => link.inFooter).map((link) => link.href);
    assert.deepEqual(footerLinks, ["/terms", "/privacy", "https://backbonesolutions.ai/consultation"]);
  });
  await check(`${KIT}: no old product names`, async () => {
    const copy = await visibleCopy();
    none(oldProductNames.filter((name) => copy.includes(name)), `${KIT}: old product names`);
  });

  // ---------- site pages: home, /steps, /safety, /tools, /about, Terms, Privacy (the Stage look) ----------
  const stripState = (html) => html.replace(/\s*aria-current="page"/g, "").replace(/\s*aria-expanded="(true|false)"/g, "").replace(/\s*class="st-nav is-open"/g, ' class="st-nav"');
  const siteNav = async () => page.evaluate(() => {
    const header = [...document.querySelectorAll("header")].find((h) => !h.closest("main"));
    const nav = header?.querySelector("nav#public-navigation-links");
    return {
      label: nav?.getAttribute("aria-label") || null,
      links: nav ? [...nav.querySelectorAll("a")].map((a) => ({ text: a.textContent.replace(/\s+/g, " ").trim(), href: a.getAttribute("href"), current: a.getAttribute("aria-current") })) : [],
      headerLinks: header ? [...header.querySelectorAll("a")].map((a) => ({ text: a.textContent.replace(/\s+/g, " ").trim(), href: a.getAttribute("href"), checkout: a.hasAttribute("data-checkout-link") })) : [],
      toggle: header?.querySelector("button.st-nav-toggle")?.getAttribute("aria-label") || null,
    };
  });
  // Every live follower count on the page: where it sits and what it says (the total, "followers", and for screen
  // readers the platforms it comes from).
  const followerCounts = async () => page.evaluate(() => [...document.querySelectorAll(".st-followers")].map((p) => ({
    where: p.closest("header") ? "header" : p.closest("footer") ? "footer" : "other",
    n: p.querySelector(".st-followers-n")?.textContent.trim() ?? null,
    label: p.querySelector(".st-followers-l")?.textContent.trim() ?? null,
    where_from: p.querySelector(".mx-sr")?.textContent.replace(/^,\s*/, "").trim() ?? null,
  })));
  let siteChrome = null;
  for (const { route, h1 } of sitePages) {
    await check(`${route}: one <main>, h1 "${h1}", the site header (Setups, Safety, Tools, About Murad, the live count, Follow) and the site footer`, async () => {
      const m = mark();
      await visit(route, { settle: 500 });
      const h1s = await page.evaluate(() => [...document.querySelectorAll("h1")].map((h) => h.innerText.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim().toLowerCase()));
      assert.deepEqual(h1s, [h1.toLowerCase()]);
      assert.equal(await page.locator("main").count(), 1);
      assert.equal(await page.title(), publicPageMetadata[route].title);
      assert.equal(await page.getAttribute('link[rel="canonical"]', "href"), `https://aiwithmurda.com${route}`);
      assert.equal(await page.getAttribute('meta[property="og:image"]', "content"), "https://aiwithmurda.com/og-card.png");
      const nav = await siteNav();
      assert.equal(nav.label, "Public navigation");
      assert.equal(nav.toggle, "Open navigation");
      assert.deepEqual(nav.links.map(({ text, href }) => ({ text, href })), navLinks);
      const current = nav.links.filter((link) => link.current === "page").map((link) => link.href);
      assert.deepEqual(current, navLinks.some((link) => link.href === route) ? [route] : [], "aria-current marks the page you are on");
      assert.deepEqual(nav.headerLinks.map((link) => link.href), ["/", ...navLinks.map((link) => link.href), INSTAGRAM_URL], "the header holds the logo, the four nav links and the Follow link only (no My Downloads, no Free Starter Pack, no buy button)");
      assert.equal(nav.headerLinks.at(-1).text, "Follow @aiwithmurda on Instagram", "the Follow link says where it goes");
      assert(!nav.headerLinks.some((link) => link.checkout), "no checkout link in the site header");
      assert.deepEqual(await followerCounts(), [
        { where: "header", n: liveFollowersShown.n, label: liveFollowersShown.label, where_from: liveFollowersShown.where },
        { where: "footer", n: liveFollowersShown.n, label: liveFollowersShown.label, where_from: liveFollowersShown.where },
      ], "the live follower count, in the header and the footer, from /api/followers/live");
      const chrome = await chromeHtml();
      assert.equal(chrome.headers, 1);
      assert.equal(chrome.footers, 1);
      if (!siteChrome) siteChrome = chrome;
      assert.equal(stripState(chrome.header), stripState(siteChrome.header), "header differs from the home page");
      assert.equal(chrome.footer, siteChrome.footer, "footer differs from the home page");
      const footer = await page.evaluate(() => {
        const f = [...document.querySelectorAll("footer")].find((el) => !el.closest("main"));
        return {
          text: f.innerText,
          outro: [...f.querySelectorAll(".st-outro a")].map((a) => ({ text: a.textContent.replace(/\s+/g, " ").trim(), href: a.getAttribute("href") })),
          cols: [...f.querySelectorAll(".st-footer-cols > div")].map((col) => ({ head: col.querySelector(".st-foot-h")?.textContent.trim(), links: [...col.querySelectorAll("a")].map((a) => ({ text: a.textContent.replace(/\s+/g, " ").trim(), href: a.getAttribute("href") })) })),
        };
      });
      assert(footer.text.includes("Practical AI tools and setup kits. Download it. Make it yours."), "footer blurb");
      assert.deepEqual(footer.outro, [{ text: "Follow @aiwithmurda", href: INSTAGRAM_URL }], "the footer's big Follow button goes to Instagram");
      assert.deepEqual(footer.cols.map((col) => col.head), ["Tools", "Murad", "Follow", "Fine print"]);
      assert.deepEqual(footer.cols[0].links, [{ text: "All tools", href: "/tools" }, ...tools.map((tool) => ({ text: tool.shortName, href: tool.href }))]);
      assert.deepEqual(footer.cols[1].links, [{ text: "Meet Murad", href: "/about" }, { text: "Free setups", href: "/steps" }, { text: "Contact", href: "https://backbonesolutions.ai/consultation" }]);
      assert.deepEqual(footer.cols[2].links, [{ text: "@aiwithmurda", href: INSTAGRAM_URL }, { text: "YouTube", href: YOUTUBE_URL }]);
      assert.deepEqual(footer.cols[3].links.map((link) => link.href), ["/terms", "/privacy"]);
      const { requests: pageRequests, consoleErrors: errors, pageErrors: crashes } = since(m);
      none(pageRequests.filter((r) => (r.path.startsWith("/api/") && !isFollowerCall(r)) || !r.sameOrigin).map((r) => `${r.method} ${r.url}`), `${route}: /api/ calls other than GET /api/followers/live, or cross-origin requests`);
      assert.equal(pageRequests.filter(isFollowerCall).length, 1, `${route}: one request for the live follower count (the header and footer share it)`);
      none(errors.map((e) => e.text), `${route}: console errors`);
      none(crashes.map((e) => e.message), `${route}: page errors`);
    });
    await check(`${route}: no link to a retired page, no checkout link, no old product names`, async () => {
      const links = await linkInventory();
      none(links.filter((link) => link.href && link.href.startsWith("/") && retiredPagePaths.some((p) => p.test(link.href.split(/[?#]/)[0]))).map((link) => `"${link.text}" -> ${link.href}`), `${route}: links to retired pages`);
      none(links.filter((link) => link.checkout || /whop\.com|checkout\.stripe|buy\.stripe|placeholder-checkout/i.test(link.href || "")).map((link) => `"${link.text}" -> ${link.href}`), `${route}: checkout links (the buyer reads the kit page first)`);
      const copy = await visibleCopy();
      none(oldProductNames.filter((name) => copy.includes(name)), `${route}: old product names`);
    });
    await check(`${route}: no placeholders (no data-placeholder element, no visible text matching /placeholder/i); only Automatic answers buyers by itself`, async () => {
      await placeholderAudit(route);
      none(await actsAloneViolations(), `${route}: sentences saying Muse acts by itself outside the Automatic setup`);
    });
    await check(`${route}: the kit is free here too: no "$27", no "one time", no price amount (text, title, meta, og, twitter)`, async () => {
      await paidCopyAudit(route);
    });
    if (route !== "/terms" && route !== "/privacy") {
      await check(`${route}: copy rules (no em or en dash, no banned words, no "guarantee", no "coming soon")`, async () => {
        const copy = allowedSetupCopy.reduce((text, allowed) => text.replace(allowed, ""), await visibleCopy());
        none([...copy.matchAll(/.{0,30}[—–].{0,30}/g)].map((m) => m[0]), "em or en dash");
        const hits = bannedCopy.flatMap(([pattern, name]) => (copy.match(new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`)) || []).map((m) => `${name}: "${m}"`));
        none(hits, "banned copy");
        none(copy.match(/.{0,30}(guarantee|coming soon).{0,30}/gi) || [], '"guarantee" or "coming soon"');
      });
    }
  }

  await check("/: the stage hero (pill, h1, lede, two actions, the New ticker to /safety, the reel with Murad), the library of every setup, the safety steps and the kit, the featured kit, what's new with real dates, the story", async () => {
    await visit("/", { settle: 300 });
    const home = await page.evaluate(() => {
      const t = (el) => (el?.textContent || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
      const hero = document.querySelector("main > section.st-hero");
      const library = document.querySelector("main #library");
      const featured = document.querySelector("main #featured");
      const ticker = hero?.querySelector("a.st-ticker--link");
      const reel = hero?.querySelector("figure.st-reel img");
      const search = library?.querySelector('input[type="search"]');
      return {
        sections: [...document.querySelectorAll("main > section")].map((section) => section.id),
        pill: t(hero?.querySelector(".st-pill")),
        lede: t(hero?.querySelector(".st-lede")),
        actions: [...(hero?.querySelectorAll(".st-hero-copy .st-actions a") || [])].map((a) => ({ text: t(a), href: a.getAttribute("href") })),
        ticker: ticker ? { tag: t(ticker.querySelector(".st-ticker-tag")), bar: t(ticker.querySelector(".st-ticker-bar")), href: ticker.getAttribute("href") } : null,
        reel: reel ? { src: reel.getAttribute("src"), alt: reel.getAttribute("alt"), loaded: reel.complete && reel.naturalWidth > 0, strap: t(hero.querySelector("figure.st-reel figcaption")) } : null,
        libraryHeading: t(library?.querySelector("h2")),
        search: search ? t(document.querySelector(`label[for="${search.id}"]`)) : null,
        cards: [...(library?.querySelectorAll(".st-wall > li > a.st-card") || [])].map((a) => ({ href: a.getAttribute("href"), title: t(a.querySelector(".st-card-title")), meta: t(a.querySelector(".st-card-meta")), dialog: a.getAttribute("aria-haspopup") })),
        chips: [...(library?.querySelectorAll(".st-chips button") || [])].map((b) => ({ label: t(b.firstChild), count: Number(t(b.querySelector(".st-chip-n"))), pressed: b.getAttribute("aria-pressed") })),
        featured: featured ? {
          heading: t(featured.querySelector("h2")),
          text: t(featured),
          tickers: [...featured.querySelectorAll(".st-ticker--price")].map((ticker) => ({ tag: t(ticker.querySelector(".st-ticker-tag")), bar: t(ticker.querySelector(".st-ticker-bar")), text: t(ticker) })),
          img: featured.querySelector("img")?.getAttribute("src"),
          links: [...featured.querySelectorAll("a")].map((a) => ({ text: t(a), href: a.getAttribute("href") })),
        } : null,
        log: [...document.querySelectorAll("main #new .st-log > li > a")].map((a) => ({ href: a.getAttribute("href"), date: a.querySelector("time")?.getAttribute("datetime"), shown: t(a.querySelector("time")), title: t(a.querySelector(".st-log-title")), body: t(a.querySelector(".st-log-body")) })),
        story: t(document.querySelector("main #murad h2")),
      };
    });
    assert.deepEqual(home.sections, ["", "library", "featured", "new", "murad"], "the stage, the library, the featured kit, what's new, the story");
    assert.equal(home.pill, "Practical AI tools");
    assert.equal(home.lede, "Every setup from my how-to videos, free. Find the video you came from, copy the prompt, and change the parts in [brackets] to fit your store.");
    assert.deepEqual(home.actions, [{ text: "Find your video", href: "#library" }, { text: "See the kit", href: KIT }]);
    assert.deepEqual(home.ticker, { tag: "New", bar: "My Claude Duet safety steps", href: "/safety" });
    assert(home.reel, "the reel with Murad on the stage");
    assert.deepEqual(home.reel, { src: "/images/murad-cutout.webp", alt: "Murad, the builder behind AI with Murda", loaded: true, strap: "Murad@aiwithmurda" });
    assert.equal(home.libraryHeading, "Find the video you came from.");
    assert.equal(home.search, "Search the setups", "the search box has a label");
    // One cover per card in library.js, in order: the safety steps, every setup from steps.js, the kit. Setups play in place.
    assert.deepEqual(home.cards, libraryCards.map((card) => ({ href: card.href, title: card.title, meta: card.meta, dialog: card.kind === "setup" ? "dialog" : null })));
    assert.deepEqual(setupCards.map((card) => card.href), stepsSections.map((section) => `/steps#${section.id}`), "every setup in steps.js has a cover");
    assert.deepEqual(home.chips[0], { label: "All", count: libraryCards.length, pressed: "true" }, 'the "All" chip is on and counts every cover');
    assert(home.chips.length > 1 && home.chips.every((chip) => chip.count > 0 && chip.count <= libraryCards.length), `every chip filters to at least one cover: ${JSON.stringify(home.chips)}`);
    assert(home.featured, "the featured tool panel");
    assert.equal(home.featured.heading, featuredTool.name);
    assert.equal(home.featured.img, featuredTool.image);
    for (const part of [featuredTool.audience, featuredTool.summary]) assert(home.featured.text.includes(part), `featured panel shows "${part}"`);
    // The featured price ticker of the free kit: "Free | Ebook + 2 prompts".
    const featuredTicker = tickerFor(featuredTool);
    assert.deepEqual(home.featured.tickers, [{ ...featuredTicker, text: `${featuredTicker.tag}${featuredTicker.bar}` }], `the featured panel's price ticker reads "${featuredTicker.tag} | ${featuredTicker.bar}"`);
    assert.deepEqual(home.featured.links, [{ text: featuredTool.cta, href: KIT }], "the featured panel links to the kit page only, not to checkout");
    // What's new: every entry of updates.js, newest first, with its real date.
    assert.deepEqual(home.log, updates.map((u) => ({ href: u.href, date: u.date, shown: shortDate(u.date), title: u.title, body: u.body })));
    assert.deepEqual(updates.map((u) => u.date), [...updates.map((u) => u.date)].sort().reverse(), "newest first");
    assert.equal(home.story, "I started with a store. Then I started building.");
  });

  await check('/: the library search and filters (a word narrows the covers, "/" jumps to the search, a chip filters, nothing matching offers the way back)', async () => {
    await visit("/", { settle: 300 });
    const library = page.locator("main #library");
    const search = library.getByLabel("Search the setups");
    const hrefs = () => library.locator(".st-wall a.st-card").evaluateAll((cards) => cards.map((a) => a.getAttribute("href")));
    const status = async () => norm(await library.locator(".st-library-count").textContent());
    assert.deepEqual(await hrefs(), libraryCards.map((card) => card.href));
    assert.equal(await status(), "", "no count while nothing is filtered");
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("/");
    assert.equal(await search.evaluate((el) => el === document.activeElement), true, '"/" puts the cursor in the search');
    await search.fill("invoice");
    const invoice = libraryCards.filter((card) => card.search.includes("invoice"));
    assert(invoice.some((card) => card.id === "invoice"), "the invoice setup matches its own name");
    assert.deepEqual(await hrefs(), invoice.map((card) => card.href), "a word shows only the covers that match it");
    assert.equal(await status(), `${invoice.length} of ${libraryCards.length}`);
    await search.fill("");
    const safetyChip = library.locator(".st-chips button", { hasText: "Safety" });
    await safetyChip.click();
    assert.equal(await safetyChip.getAttribute("aria-pressed"), "true");
    assert.deepEqual(await hrefs(), libraryCards.filter((card) => card.job === "safety").map((card) => card.href), "the Safety chip shows the safety steps");
    await safetyChip.click();
    assert.equal(await safetyChip.getAttribute("aria-pressed"), "false", "a second tap turns the chip off");
    assert.deepEqual(await hrefs(), libraryCards.map((card) => card.href));
    await search.fill("zzzzqx");
    assert.deepEqual(await hrefs(), [], "nothing matches");
    assert.equal(norm(await library.locator(".st-library-empty p").textContent()), "Nothing here matches. Try another word.");
    await library.getByRole("button", { name: "Show everything" }).click();
    assert.equal(await search.inputValue(), "");
    assert.deepEqual(await hrefs(), libraryCards.map((card) => card.href), "Show everything brings every cover back");
  });

  // /steps and /safety: every word from steps.js and safety.js, a section per setup, prompts word for word.
  const setupPage = async (listId) => page.evaluate((listId) => {
    const t = (el) => (el?.textContent || "").replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
    const list = document.querySelector(`main nav#${listId}`);
    return {
      listLabel: list?.getAttribute("aria-label") ?? null,
      wall: [...(list?.querySelectorAll(".st-wall > li > a.st-card") || [])].map((a) => ({ href: a.getAttribute("href"), title: t(a.querySelector(".st-card-title")), video: a.querySelector(".st-card-video") ? t(a.querySelector(".st-card-video")) : null })),
      sections: [...document.querySelectorAll("main section.st-setup")].map((s) => ({
        id: s.id,
        number: t(s.querySelector(".st-kicker-n")),
        title: t(s.querySelector("h2")),
        titleId: s.querySelector("h2")?.id ?? null,
        steps: [...s.querySelectorAll("ol.st-steps > li")].map(t),
        prompts: [...s.querySelectorAll(".st-plate")].map((plate) => ({ label: t(plate.querySelector(".st-plate-label")), text: plate.querySelector(".st-plate-text")?.textContent ?? null, copy: Boolean(plate.querySelector(".st-plate-head button")) })),
        links: [...s.querySelectorAll(".st-links a")].map((a) => ({ href: a.getAttribute("href"), target: a.getAttribute("target"), rel: a.getAttribute("rel") })),
        catches: [...s.querySelectorAll(".st-catch li")].map(t),
        back: s.querySelector(".st-back a")?.getAttribute("href") ?? null,
        play: s.querySelectorAll('button[aria-haspopup="dialog"]').length,
      })),
    };
  }, listId);
  const expectSections = (shown, sections, { route, listId, play }) => {
    assert.deepEqual(shown.sections.map((s) => s.id), sections.map((s) => s.id), `${route}: one section per entry, in order`);
    sections.forEach((section, index) => {
      const s = shown.sections[index];
      const where = `${route}#${section.id}`;
      assert.equal(s.number, `${String(index + 1).padStart(2, "0")} / ${String(sections.length).padStart(2, "0")}`, `${where}: numbered`);
      assert.equal(s.title, norm(section.title), `${where}: title`);
      assert.equal(s.titleId, `${section.id}-title`, `${where}: the title is the jump target`);
      assert.deepEqual(s.steps, section.steps.map(norm), `${where}: every step, word for word`);
      assert.deepEqual(s.prompts, section.prompts.map((p) => ({ label: norm(p.label), text: p.text, copy: true })), `${where}: every prompt word for word, each with a Copy button`);
      assert.deepEqual(s.links, (section.links || []).map((l) => ({ href: l.href, target: "_blank", rel: "noopener noreferrer" })), `${where}: links`);
      assert.deepEqual(s.catches, (section.catches || []).map(norm), `${where}: the catch, word for word`);
      assert.equal(s.back, `#${listId}`, `${where}: a way back to the list`);
      assert.equal(s.play, play ? 1 : 0, `${where}: ${play ? "a Play it button" : "no player"}`);
    });
  };

  await check(`/steps: a cover per setup in steps.js (each plays in place, each links to its section), then one section per setup with its steps, every prompt word for word, links and the catch`, async () => {
    await visit("/steps", { settle: 300 });
    const shown = await setupPage("steps-list");
    assert.equal(shown.listLabel, "Pick your video");
    assert.deepEqual(shown.wall, stepsSections.map((s) => ({ href: `/steps#${s.id}`, title: norm(s.title), video: norm(s.video) })));
    expectSections(shown, stepsSections, { route: "/steps", listId: "steps-list", play: true });
  });

  await check(`/safety: the address stays /safety (no redirect); five step covers, then the five steps numbered 01 to 05 (the text refers to them), every prompt word for word, links and the catch`, async () => {
    await visit("/safety", { settle: 300 });
    assert.equal(new URL(page.url()).pathname, "/safety", "no redirect: the ManyChat SAFETY flow links here");
    const shown = await setupPage("safety-list");
    assert.equal(shown.listLabel, "The steps");
    assert.deepEqual(shown.wall, safetySections.map((s) => ({ href: `#${s.id}`, title: norm(s.title), video: null })));
    expectSections(shown, safetySections, { route: "/safety", listId: "safety-list", play: false });
    const lede = norm(await page.locator("main .st-pagehero .st-lede").textContent());
    assert.equal(lede, norm(safetyPage.lede), "the lede, word for word");
    assert.equal(norm(await page.locator("main .st-note").textContent()), norm(safetyPage.note), "the note, word for word");
  });

  await check("deep links (/steps#invoice, /safety#rules, as in the ManyChat replies): the page lands on the section, its title right under the sticky header, with keyboard focus on it", async () => {
    for (const [route, id] of [["/steps", "invoice"], ["/safety", "rules"]]) {
      await visit(`${route}#${id}`, { settle: 1500 });
      const landed = await page.evaluate((id) => ({
        headerBottom: document.querySelector("header.st-header").getBoundingClientRect().bottom,
        titleTop: document.getElementById(`${id}-title`).getBoundingClientRect().top,
        scrollY: window.scrollY,
        focus: document.activeElement?.id ?? null,
      }), id);
      assert(landed.scrollY > 0, `${route}#${id}: the page scrolled to the section`);
      assert(landed.titleTop >= landed.headerBottom && landed.titleTop <= landed.headerBottom + 200, `${route}#${id}: the section title shows right under the header (header bottom ${Math.round(landed.headerBottom)}, title top ${Math.round(landed.titleTop)})`);
      assert.equal(landed.focus, `${id}-title`, `${route}#${id}: keyboard focus on the section title`);
    }
  });

  await check("reel player: a setup cover opens it in place (the address stays the same), one bar per beat, a filled blank goes into the copied prompt, Back closes it with focus on the cover; the words stay for /steps; Play it and Escape; Clear", async () => {
    const stock = setupCards.find((card) => card.id === "stock");
    const lastPrompt = stock.section.prompts.at(-1);
    assert(lastPrompt.text.includes("[item]"), "the stock setup's last prompt has an [item] blank");
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
    await visit("/", { settle: 300 });
    await page.evaluate(() => localStorage.removeItem("aiwm-blanks-v1"));
    const m = mark();
    await page.locator(`main #library a.st-card[href="${stock.href}"]`).click();
    const dialog = page.locator("dialog.st-player[open]");
    await dialog.waitFor();
    assert.equal(new URL(page.url()).pathname + new URL(page.url()).hash, "/", "the address stays the same while it plays");
    assert.equal(norm(await dialog.locator("#st-player-title").textContent()), norm(stock.section.title));
    const beats = stock.section.steps.length + stock.section.prompts.length + 1;
    assert.equal(await dialog.locator(".st-player-bars button").count(), beats, "one bar per beat: each step, each prompt, the catch");
    for (let n = 1; n < stock.section.steps.length + stock.section.prompts.length; n += 1) await dialog.getByRole("button", { name: "Next" }).click();
    const plate = dialog.locator(".st-plate");
    assert.equal(await plate.locator(".st-plate-text").textContent(), lastPrompt.text, "the prompt, word for word");
    await plate.locator(".st-fill-toggle").click();
    await plate.getByLabel("Item").fill("Charizard Funko Pop");
    assert.deepEqual(await plate.locator(".st-plate-text .st-blank.is-filled").allTextContents(), ["Charizard Funko Pop"], "the words show inside the prompt as you type");
    await plate.locator(".st-plate-head button").click();
    await page.waitForFunction(() => document.querySelector("dialog.st-player[open] .st-slam"));
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), lastPrompt.text.replace("[item]", "Charizard Funko Pop"), "Copy puts the filled-in prompt on the clipboard");
    await page.goBack();
    await page.waitForFunction(() => !document.querySelector("dialog.st-player[open]"));
    assert.equal(new URL(page.url()).pathname, "/", "Back closes the player and stays on the page");
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("st-card")), true, "focus goes back to the cover");
    none(since(m).pageErrors.map((e) => e.message), "page errors in the player");
    await visit("/steps#stock", { settle: 1000 });
    assert.deepEqual(await page.locator("#stock .st-plate-text .st-blank.is-filled").allTextContents(), ["Charizard Funko Pop"], "the words stay in this browser and show on /steps");
    await page.locator("#stock .st-setup-meta button[aria-haspopup='dialog']").click();
    await page.locator("dialog.st-player[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("dialog.st-player[open]"));
    assert.match(await page.evaluate(() => document.activeElement?.textContent || ""), /^Play it/, "Escape closes it and focus goes back to Play it");
    const stepsPlate = page.locator("#stock .st-plate").last();
    await stepsPlate.locator(".st-fill-toggle").click();
    await stepsPlate.getByRole("button", { name: /^Clear/ }).click();
    assert.equal(await page.locator("#stock .st-blank.is-filled").count(), 0, "Clear empties the blanks");
    await page.evaluate(() => localStorage.removeItem("aiwm-blanks-v1"));
  });

  await check("live follower count: shown only when /api/followers/live answers with a real total; when it doesn't, no number shows and Follow still works", async () => {
    followersDown = true;
    try {
      await visit("/", { settle: 500 });
      assert.deepEqual(await followerCounts(), [], "no number is made up");
      assert.equal(await page.locator("header .st-follow").isVisible(), true, "the Follow link still shows");
      assert.equal(await page.locator("header .st-follow").getAttribute("href"), INSTAGRAM_URL);
    } finally {
      followersDown = false;
    }
  });

  await check("/tools: one card per tool in tools.js, each one link (one tab stop) to its page", async () => {
    await visit("/tools", { settle: 300 });
    const cards = await page.evaluate(() => [...document.querySelectorAll("main .st-toolgrid > li")].map((li) => ({
      links: [...li.querySelectorAll("a, button, [tabindex]")].map((a) => a.getAttribute("href")),
      text: li.textContent.replace(/\s+/g, " ").trim(),
      img: li.querySelector("img")?.getAttribute("src"),
      tickers: [...li.querySelectorAll(".st-ticker--price")].map((ticker) => ({ tag: ticker.querySelector(".st-ticker-tag")?.textContent.replace(/\s+/g, " ").trim(), bar: ticker.querySelector(".st-ticker-bar")?.textContent.replace(/\s+/g, " ").trim() })),
    })));
    assert.equal(cards.length, tools.length);
    tools.forEach((tool, index) => {
      assert.deepEqual(cards[index].links, [tool.href], `${tool.slug}: one link`);
      for (const part of [tool.name, tool.audience, tool.summary, tool.cta]) assert(cards[index].text.includes(part), `${tool.slug} card shows "${part}"`);
      // The free kit's card ticker reads "Free | Ebook + 2 prompts".
      assert.deepEqual(cards[index].tickers, [tickerFor(tool)], `${tool.slug} card's price ticker reads "${tickerFor(tool).tag} | ${tickerFor(tool).bar}"`);
      assert.equal(cards[index].img, tool.image);
    });
    // Label in name (WCAG 2.5.3): the link's name holds the tool name, the price and the visible go-label; the name is a heading.
    const named = await page.evaluate(() => [...document.querySelectorAll("main .st-toolcard")].map((a) => ({
      ids: (a.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean).map((id) => document.getElementById(id)?.textContent.replace(/\s+/g, " ").trim()),
      heading: a.querySelector("h2")?.textContent.trim(),
    })));
    tools.forEach((tool, index) => {
      const ticker = tickerFor(tool);
      assert.deepEqual(named[index].ids, [tool.name, `${ticker.tag}${ticker.bar}`, tool.cta], `${tool.slug}: the link is named by its name, price and "${tool.cta}"`);
      assert.equal(named[index].heading, tool.name, `${tool.slug}: the tool name is an h2`);
    });
    const snapshot = await page.locator("main .st-toolgrid").ariaSnapshot();
    const firstTicker = tickerFor(tools[0]);
    assert(snapshot.includes(`link "${tools[0].name} ${firstTicker.tag} ${firstTicker.bar} ${tools[0].cta}"`), `accessible name in ${snapshot}`);
  });

  await check("/about: main's About page with his photo, the tools CTA, the four stops (A store to These files), YouTube and Instagram only", async () => {
    await visit("/about", { settle: 300 });
    const about = await page.evaluate(() => ({
      photo: (() => { const img = document.querySelector("main .st-about-photo img"); return img ? { src: img.getAttribute("src"), alt: img.getAttribute("alt"), loaded: img.complete && img.naturalWidth > 0 } : null; })(),
      stops: [...document.querySelectorAll("main .st-route-stops > li")].map((li) => ({ n: li.querySelector(".st-route-n")?.textContent.trim(), name: li.querySelector(".st-route-name")?.textContent.trim(), now: li.classList.contains("is-now") })),
      cta: [...document.querySelectorAll("main .st-about-copy .st-actions a")].map((a) => ({ text: a.textContent.replace(/[’‘]/g, "'").trim(), href: a.getAttribute("href") })),
      elsewhere: [...document.querySelectorAll("main .st-about-links a")].map((a) => ({ name: a.querySelector(".st-about-link-name")?.textContent.trim(), href: a.getAttribute("href") })),
      text: document.querySelector("main").innerText.replace(/[’‘]/g, "'"),
    }));
    assert.deepEqual(about.photo, { src: "/images/murad.jpg", alt: "Murad Dahche", loaded: true });
    assert.deepEqual(about.stops, [
      { n: "01", name: "A store", now: false },
      { n: "02", name: "Inventory", now: false },
      { n: "03", name: "Point of sale", now: false },
      { n: "04", name: "These files", now: true },
    ]);
    assert.deepEqual(about.cta, [{ text: "See what I've packaged", href: "/tools" }]);
    assert.deepEqual(about.elsewhere, [{ name: "YouTube", href: YOUTUBE_URL }, { name: "Instagram", href: INSTAGRAM_URL }]);
    assert(about.text.includes("Everything here is a setup you can adapt."));
    assert(about.text.includes("60-day streaming challenge"), "his 60-day challenge history stays");
  });

  await check(`/terms: "Purchases and access" says "${termsKitSentence}"`, async () => {
    await visit("/terms");
    const sections = await page.evaluate(() => [...document.querySelectorAll("main section")]
      .filter((section) => /^purchases and access$/i.test(section.querySelector("h2")?.textContent.trim() || ""))
      .map((section) => [...section.querySelectorAll("p")].map((p) => p.textContent.replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim()).join(" ")));
    assert.equal(sections.length, 1, 'one "Purchases and access" section');
    assert(sections[0].includes(termsKitSentence), `"Purchases and access" says the kit is free: "${sections[0]}"`);
    assert(!/one[\s-]time purchase|checkout and delivery run through whop/i.test(sections[0]), `"Purchases and access" still calls the kit a purchase: "${sections[0]}"`);
  });

  await check("/terms and /privacy: the back link goes to /tools", async () => {
    for (const route of ["/terms", "/privacy"]) {
      await visit(route);
      const back = await page.locator("main .mx-legal-end a", { hasText: "Back to the tools" }).getAttribute("href");
      assert.equal(back, "/tools", route);
    }
  });

  await check("site header at 390: the live count and Follow show without opening the menu; the menu opens, Escape closes it and returns focus to the toggle; Tab goes from the toggle into the menu", async () => {
    await visit("/", { settle: 500 });
    const toggle = page.locator("button.st-nav-toggle");
    const nav = page.locator("#public-navigation-links");
    assert.equal(await page.locator("header .st-follow").isVisible(), true, "Follow shows on the phone");
    assert.equal(norm(await page.locator("header .st-followers-n").textContent()), liveFollowersShown.n);
    assert.equal(await page.locator("header .st-followers-n").isVisible(), true, "the live count shows on the phone");
    assert.equal(await nav.isVisible(), false, "menu closed on load");
    await toggle.click();
    assert.equal(await toggle.getAttribute("aria-label"), "Close navigation");
    assert.equal(await toggle.getAttribute("aria-expanded"), "true");
    assert.equal(await nav.isVisible(), true, "menu open");
    await toggle.focus();
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.textContent.trim()), navLinks[0].text, "Tab from the toggle reaches the first menu link");
    await page.keyboard.press("Escape");
    assert.equal(await nav.isVisible(), false, "Escape closes the menu");
    assert.equal(await page.evaluate(() => document.activeElement?.classList.contains("st-nav-toggle")), true, "focus returns to the toggle");
    assert.equal(await toggle.getAttribute("aria-label"), "Open navigation");
  });

  await check("site header at 1440: the four links show inline beside the logo, no toggle; the live count and Follow sit at the right end, after the links", async () => {
    await setViewport({ width: 1440, height: 900 });
    await visit("/", { settle: 500 });
    const layout = await page.evaluate(() => {
      const header = document.querySelector("header.st-header");
      const brand = header.querySelector(".mx-brand").getBoundingClientRect();
      const links = [...header.querySelectorAll("#public-navigation-links a")].map((a) => a.getBoundingClientRect());
      const container = header.querySelector(".st-header-in").getBoundingClientRect();
      const count = header.querySelector(".st-followers")?.getBoundingClientRect();
      const follow = header.querySelector(".st-follow").getBoundingClientRect();
      return {
        toggle: getComputedStyle(header.querySelector(".st-nav-toggle")).display,
        brandLeft: brand.left - container.left,
        followRight: container.right - follow.right,
        visible: links.every((b) => b.width > 0),
        countVisible: Boolean(count && count.width > 0),
        order: Boolean(count) && links.at(-1).right <= count.left && count.right <= follow.left,
      };
    });
    await setViewport(phone);
    assert.equal(layout.toggle, "none");
    assert(layout.visible, "nav links visible");
    assert(layout.countVisible, "the live count shows");
    assert(layout.order, "the links, then the live count, then Follow");
    assert(Math.abs(layout.brandLeft) <= 1, "logo flush with the container's left edge");
    assert(layout.followRight >= -1 && layout.followRight <= 24, `Follow ends near the container's right edge (${layout.followRight}px)`);
  });

  // ---------- paths without a page of their own ----------
  for (const route of ["/kit", "/store/memory-os", "/nope"]) {
    await check(`${route}: renders the home page client-side`, async () => {
      const m = mark();
      await visit(route, { settle: 500 });
      assert.equal(new URL(page.url()).pathname, route, "no client-side redirect");
      const h1s = await page.evaluate(() => [...document.querySelectorAll("h1")].map((h) => h.textContent.replace(/\s+/g, " ").trim()));
      assert.deepEqual(h1s, [homeH1]);
      assert.equal(await page.locator(".app-shell, .overlay-route, .admin-gate-shell, .sp").count(), 0);
      assert.equal(await page.title(), publicPageMetadata["/"].title);
      assert.equal(await page.getAttribute('link[rel="canonical"]', "href"), "https://aiwithmurda.com/");
      const { requests: pageRequests, consoleErrors: errors, pageErrors: crashes } = since(m);
      none(pageRequests.filter((r) => (r.path.startsWith("/api/") && !isFollowerCall(r)) || !r.sameOrigin).map((r) => `${r.method} ${r.url}`), `${route}: /api/ calls other than GET /api/followers/live, or cross-origin requests`);
      none(errors.map((e) => e.text), `${route}: console errors`);
      none(crashes.map((e) => e.message), `${route}: page errors`);
    });
  }
  // The server 301s these to /tools/musekit (smoke-retired-routes.mjs); the app also reads them case-insensitively.
  for (const route of ["/tools/Musekit", "/TOOLS/MUSEKIT/"]) {
    await check(`${route}: the app renders the kit page (paths are read in lower case)`, async () => {
      await visit(route, { settle: 300 });
      assert.equal(norm(await page.locator("h1").first().textContent()), salesH1);
      assert.equal(await page.locator(".public-site--kit .sp-header [data-checkout-link]").count(), 1);
      assert.equal(await page.getAttribute('link[rel="canonical"]', "href"), `https://aiwithmurda.com${KIT}`);
    });
  }

  // ---------- admin and OBS overlays (contracts carried over from the retired storefront suite) ----------
  await setViewport({ width: 1440, height: 1000 });
  await check("/admin: login gate blocks a signed-out visitor and a signed-in non-admin", async () => {
    await page.evaluate(() => localStorage.removeItem("sp-test-auth"));
    await visit("/admin?view=overlay");
    await page.getByRole("heading", { name: "Admin login required" }).waitFor();
    assert.equal(await page.locator(".app-shell, .overlay-route").count(), 0, "Admin overlay must stay behind login");
    await page.getByLabel("Admin email").fill("buyer@example.com");
    await page.getByLabel("Password", { exact: true }).fill("Test-only-password-123!");
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await page.getByText("This Supabase profile is signed in, but it is not on the admin allowlist.").waitFor();
    assert.equal(await page.locator(".app-shell").count(), 0, "A paid customer is not an admin");
  });
  await check("/admin: owner workspace with 5 navigation buttons, both overlays, dashboard, daily log, deck, settings", async () => {
    adminAllowed = true;
    await visit("/admin?view=overlay");
    await page.getByRole("heading", { name: "OBS Overlay", exact: true }).waitFor();
    assert.equal(await page.locator(".overlay-showcase").count(), 2, "Both scoreboard and follower overlays remain available");
    await screenshot("admin-overlay-desktop");
    const adminNav = page.getByRole("navigation", { name: "Main navigation", exact: true });
    assert.equal(await adminNav.getByRole("button").count(), 5);
    await adminNav.getByRole("button", { name: "Dashboard", exact: true }).click();
    await page.locator(".dashboard-grid").waitFor();
    await screenshot("admin-dashboard-desktop");
    for (const [label, heading] of [["Daily Log", "Today’s Command"], ["Deck", "Proof Deck"], ["Settings", "Settings"]]) {
      await adminNav.getByRole("button", { name: label, exact: true }).click();
      await page.getByRole("heading", { name: heading, exact: true }).waitFor();
    }
  });
  for (const route of ["/obs", "/overlay", "/obs/followers", "/overlay/followers", "/?view=overlay"]) {
    await check(`${route}: renders .overlay-route and requests /api/daily-logs`, async () => {
      const m = mark();
      await visit(route);
      assert.equal(await page.locator(".overlay-route").count(), 1);
      assert.equal(await page.locator(".sp, .sp-header").count(), 0, "overlay must not render the sales page");
      assert(since(m).requests.some((request) => request.path === "/api/daily-logs"), `${route}: broadcast data still loads`);
    });
  }
  await check("/ and /tools/musekit: a signed-in owner still gets the public pages, not the workspace", async () => {
    await visit("/");
    assert.equal(await page.locator(".app-shell, .overlay-route").count(), 0);
    assert.equal(norm(await page.locator("h1").first().textContent()), homeH1);
    await visit(KIT);
    assert.equal(await page.locator(".app-shell, .overlay-route").count(), 0);
    assert.equal(norm(await page.locator("h1").first().textContent()), salesH1);
  });
  await check("no browser runtime errors on any route", async () => {
    none(pageErrors, "page errors");
  });
} finally {
  await browser.close();
}

const failed = results.filter((r) => r.result === "FAIL");
await fs.writeFile(path.join(output, "report.json"), JSON.stringify({
  result: failed.length ? "FAIL" : "PASS",
  base,
  checks: results,
  requests: requests.filter((r) => r.path.startsWith("/api/") || !r.sameOrigin),
  consoleErrors,
  pageErrors,
  scope: "Local UI tests against the Vite dev server with mocked auth and /api. No real payment or production request.",
}, null, 2));
if (failed.length) {
  console.log(`FAIL: ${failed.length} of ${results.length} sales page checks failed. Report: ${path.join(output, "report.json")}`);
  process.exitCode = 1;
} else {
  console.log(`PASS: Home, /steps, /safety, /tools, /about, kit sales page, Terms, Privacy, the reel player, admin and overlay contracts (${results.length} checks, ${viewports.length} viewports). Report: ${path.join(output, "report.json")}`);
}
