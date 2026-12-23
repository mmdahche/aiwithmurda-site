import React, { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { footerNotes } from "../data/museKit.js";
import { tools } from "../data/tools.js";
import { BuyButton } from "../pages/SalesPage.jsx";
import { formatCount, listPlatforms, useLiveFollowers } from "./useLiveFollowers.js";

/*
  Headers and footers for the public site.

  SiteHeader / SiteFooter: every site page (home, /steps, /safety, /tools, /about, /terms, /privacy),
  in the Stage look. Names that tests and assistive tech rely on, keep them as written:
  the "Open navigation" / "Close navigation" toggle label, the "Public navigation" landmark with
  id "public-navigation-links", and the links inside it.
  The header also carries the live follower count (real numbers only, hidden until they load) and a
  quick Follow link to Instagram.

  KitHeader / KitFooter: the Muse Control Kit sales page (/tools/musekit) only. One product, one
  decision: the logo and the buy button, no menu (Noor's brief). To give the kit page the full site
  header instead, render <SiteHeader activeRoute="/tools/musekit" /> there in src/App.jsx.
*/

export const INSTAGRAM_URL = "https://www.instagram.com/aiwithmurda/";
export const YOUTUBE_URL = "https://www.youtube.com/channel/UC9iGjtlA3R4vopdNLTGbnuw";

const navLinks = [
  { href: "/steps", label: "Setups" },
  { href: "/safety", label: "Safety" },
  { href: "/tools", label: "Tools" },
  { href: "/about", label: "About Murad" },
];

function isActive(link, activeRoute = "") {
  return activeRoute === link.href || activeRoute.startsWith(`${link.href}/`);
}

export function Brand() {
  return (
    <a className="mx-brand" href="/" aria-label="AI with Murda, home">
      <span>AI with</span>
      <span className="mx-hl">Murda</span>
    </a>
  );
}

export function InstagramIcon({ className = "st-i" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </svg>
  );
}

export function YouTubeIcon({ className = "st-i" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="m10 9 5 3-5 3z" />
    </svg>
  );
}

// The live count: a real-state dot, the total, and "followers". Ticks when the number changes.
export function FollowerCount({ className = "" }) {
  const followers = useLiveFollowers();
  if (!followers) return null;
  const where = listPlatforms(followers.platforms);
  return (
    <p className={`st-followers ${className}`} title={where ? `Live from ${where}` : undefined}>
      <span className="st-live" aria-hidden="true" />
      <span className="st-followers-n" key={followers.total}>{formatCount(followers.total)}</span>
      <span className="st-followers-l">followers</span>
      {where ? <span className="mx-sr">, live from {where}</span> : null}
    </p>
  );
}

export function SiteHeader({ activeRoute }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      toggleRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <a className="mx-skip" href="#main-content">Skip to content</a>
      <header className="st-header">
        <div className="st-wrap st-header-in">
          <Brand />
          {/* The toggle comes before the menu it opens, so Tab goes from the toggle straight into the open menu.
              stage.css keeps it last on screen with flex `order`. */}
          <button
            ref={toggleRef}
            type="button"
            className="st-nav-toggle"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="public-navigation-links"
            onClick={() => setMenuOpen((current) => !current)}
          >
            <Menu className="st-i st-i--open" aria-hidden="true" />
            <X className="st-i st-i--close" aria-hidden="true" />
          </button>
          <nav
            id="public-navigation-links"
            className={`st-nav${menuOpen ? " is-open" : ""}`}
            aria-label="Public navigation"
          >
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} aria-current={isActive(link, activeRoute) ? "page" : undefined}>
                {link.label}
              </a>
            ))}
          </nav>
          <div className="st-header-end">
            <FollowerCount />
            <a className="st-follow" href={INSTAGRAM_URL}>
              <InstagramIcon />
              <span className="st-follow-word">Follow</span>
              <span className="mx-sr"> @aiwithmurda on Instagram</span>
            </a>
          </div>
        </div>
        <span className="st-progress" aria-hidden="true" />
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="st-footer">
      <div className="st-wrap">
        <div className="st-outro">
          <p className="st-outro-mark" aria-hidden="true"><span>AI with</span> <span className="st-hl">Murda</span></p>
          <div className="st-outro-follow">
            <FollowerCount className="st-followers--lg" />
            <a className="st-btn st-btn--lg" href={INSTAGRAM_URL}><InstagramIcon /><span>Follow @aiwithmurda</span></a>
          </div>
        </div>
        <div className="st-footer-in">
          <div className="st-footer-brand">
            <Brand />
            <p>Practical AI tools and setup kits. Download it. Make it yours.</p>
            <p className="st-built"><span>Built by the founder of&nbsp;<a href="https://backbonesolutions.ai">Backbone Solutions</a></span></p>
          </div>
          <nav className="st-footer-cols" aria-label="Footer">
            <div>
              <p className="st-foot-h" id="footer-tools">Tools</p>
              <ul aria-labelledby="footer-tools">
                <li><a href="/tools">All tools</a></li>
                {tools.map((tool) => <li key={tool.slug}><a href={tool.href}>{tool.shortName}</a></li>)}
              </ul>
            </div>
            <div>
              <p className="st-foot-h" id="footer-murad">Murad</p>
              <ul aria-labelledby="footer-murad">
                <li><a href="/about">Meet Murad</a></li>
                <li><a href="/steps">Free setups</a></li>
                <li><a href="https://backbonesolutions.ai/consultation">Contact</a></li>
              </ul>
            </div>
            <div>
              <p className="st-foot-h" id="footer-follow">Follow</p>
              <ul aria-labelledby="footer-follow">
                <li><a href={INSTAGRAM_URL}><InstagramIcon />@aiwithmurda</a></li>
                <li><a href={YOUTUBE_URL}><YouTubeIcon />YouTube</a></li>
              </ul>
            </div>
            <div>
              <p className="st-foot-h" id="footer-fine-print">Fine print</p>
              <ul aria-labelledby="footer-fine-print">
                <li><a href="/terms">Terms</a></li>
                <li><a href="/privacy">Privacy</a></li>
              </ul>
            </div>
          </nav>
        </div>
        <div className="st-footer-base">
          <span>&copy; 2026 AI with Murda</span>
          <span>Downloads and written guides, not a hosted AI service.</span>
        </div>
      </div>
    </footer>
  );
}

export function KitHeader() {
  return (
    <>
      <a className="mx-skip" href="#main-content">Skip to content</a>
      <header className="mx mx-header sp-header">
        <div className="mx-container mx-header-in">
          <Brand />
          <BuyButton size="sm" label="Get the kit" />
        </div>
      </header>
    </>
  );
}

export function KitFooter() {
  return (
    <footer className="mx sp-footer">
      <div className="mx-container sp-footer-in">
        <ul className="sp-footer-notes">
          {footerNotes.map((note) => <li key={note}>{note}</li>)}
        </ul>
        <div className="sp-footer-base">
          <span>&copy; 2026 AI with Murda</span>
          <nav aria-label="Legal">
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href="https://backbonesolutions.ai/consultation">Contact</a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
