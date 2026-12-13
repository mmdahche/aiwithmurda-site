import React from "react";

/*
  The stage the reels are shot on: navy, a blue glow, and the blue grid floor running toward you.
  StageBand wraps a page's opening; ReelFrame is the home page's reel, with Murad standing on the floor,
  the big-word captions on the seam above him (one group at a time, like the reels) and his name strap.
  All of it is decoration around real content: the captions repeat the page's own words, so they are
  hidden from screen readers, and they hold still for anyone who asks for less motion.
*/

export function Floor({ className = "" }) {
  return <span className={`st-floor ${className}`} aria-hidden="true"><span /></span>;
}

export function StageBand({ as: Tag = "section", className = "", children, ...props }) {
  return <Tag className={`st-stage ${className}`} {...props}>
    <span className="st-glow" aria-hidden="true" />
    <Floor />
    {children}
  </Tag>;
}

// Each caption group: lines of words, the last word of the group in the caption box.
const defaultCaptions = [
  ["Find", "your video."],
  ["Copy", "the prompt."],
  ["Make it", "yours."],
];

function CaptionLine({ text, box }) {
  if (!box) return <span className="st-cap-line">{text}</span>;
  const cut = text.lastIndexOf(" ");
  return <span className="st-cap-line">{cut > 0 ? `${text.slice(0, cut)} ` : ""}<span className="st-hl">{text.slice(cut + 1)}</span></span>;
}

export function ReelFrame({ captions = defaultCaptions }) {
  return <figure className="st-reel">
    <span className="st-reel-bars" aria-hidden="true">{captions.map((_, i) => <i key={i} className={`st-bar st-bar--${i + 1}`} />)}</span>
    <Floor className="st-floor--reel" />
    <span className="st-reel-captions" aria-hidden="true">
      {captions.map((lines, i) => <span key={i} className={`st-cap st-cap--${i + 1}`}>
        {lines.map((line, n) => <CaptionLine key={line} text={line} box={n === lines.length - 1} />)}
      </span>)}
    </span>
    <img className="st-reel-face" src="/images/murad-cutout.webp" alt="Murad, the builder behind AI with Murda" width="820" height="820" fetchPriority="high" />
    <figcaption className="st-ticker st-reel-strap"><span className="st-ticker-tag">Murad</span><span className="st-ticker-bar">@aiwithmurda</span></figcaption>
  </figure>;
}
