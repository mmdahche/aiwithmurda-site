import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Play, Search, X } from "lucide-react";
import { libraryFilters } from "../data/library.js";

/*
  The library wall: reel-cover cards (3:4, like the Instagram profile grid) with a search box and filter
  chips. A setup card opens the reel player when `onPlay` is given; every card is still a plain link
  (its section on /steps, /safety, or the kit page), so a new tab, a long press or no JavaScript all work.
*/

const pad2 = (n) => String(n).padStart(2, "0");

// "Ask your stock before you buy" + "stock" -> Ask your [stock] before you buy, the word in the caption box.
export function captionTitle(title, word) {
  const at = word ? title.indexOf(word) : -1;
  if (at < 0) return title;
  return <>{title.slice(0, at)}<span className="st-hl">{word}</span>{title.slice(at + word.length)}</>;
}

function isTyping(target) {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

export function WallCard({ card, onPlay }) {
  const id = useId();
  const play = onPlay && card.kind === "setup";
  return <a
    className={`st-card st-card--${card.kind}`}
    href={card.href}
    aria-labelledby={`${id}-t ${id}-m`}
    aria-describedby={card.video ? `${id}-v` : undefined}
    aria-haspopup={play ? "dialog" : undefined}
    onClick={play ? (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onPlay(card, event.currentTarget);
    } : undefined}
  >
    <span className="st-card-bg" aria-hidden="true" />
    <span className="st-card-top">
      <span className="st-card-kw">{card.keyword}</span>
      {card.isNew ? <span className="st-card-new">New</span> : null}
      {card.n ? <span className="st-card-n" aria-hidden="true">{pad2(card.n)}</span> : null}
    </span>
    {card.tools?.length ? <span className="st-card-tools">{card.tools.join(" · ")}</span> : null}
    <span className="st-card-title" id={`${id}-t`}>{captionTitle(card.title, card.hl)}</span>
    {card.video ? <span className="st-card-video" id={`${id}-v`}>{card.video}</span> : null}
    <span className="st-card-foot">
      <span className="st-card-meta" id={`${id}-m`}>{card.meta}</span>
      <span className="st-card-go" aria-hidden="true">{play ? <Play className="st-i" /> : <span className="st-arrow">→</span>}</span>
    </span>
  </a>;
}

export function ReelWall({ cards, onPlay, navId, navLabel, controls = true, columns }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const searchRef = useRef(null);
  const id = useId();

  // "/" jumps to the search box, as on most library sites (not while typing somewhere else).
  useEffect(() => {
    if (!controls) return undefined;
    const onKey = (event) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [controls]);

  // Only the chips that match at least one card on this wall, with their counts.
  const chips = useMemo(() => (controls ? libraryFilters : [])
    .map((chip) => ({ ...chip, count: chip.match ? cards.filter(chip.match).length : cards.length }))
    .filter((chip) => chip.count > 0)
    .filter((chip, _, all) => chip.id === "all" || chip.count < cards.length || all.length <= 2), [cards, controls]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const active = libraryFilters.find((chip) => chip.id === filter);
  const shown = cards.filter((card) => (!active?.match || active.match(card)) && words.every((word) => card.search.includes(word)));
  const filtering = words.length > 0 || filter !== "all";

  const List = <ul className={`st-wall${columns ? ` st-wall--${columns}` : ""}`} role="list">
    {shown.map((card) => <li key={card.id}><WallCard card={card} onPlay={onPlay} /></li>)}
  </ul>;

  return <div className="st-library">
    {controls ? <div className="st-library-bar">
      <div className="st-search">
        <label className="mx-sr" htmlFor={`${id}-q`}>Search the setups</label>
        <Search className="st-i" aria-hidden="true" />
        <input
          ref={searchRef}
          id={`${id}-q`}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search: invoice, reviews, Claude"
          autoComplete="off"
          enterKeyHint="search"
        />
        {query ? <button type="button" className="st-search-clear" onClick={() => { setQuery(""); searchRef.current?.focus(); }}><X className="st-i" aria-hidden="true" /><span className="mx-sr">Clear the search</span></button> : <kbd className="st-kbd" aria-hidden="true">/</kbd>}
      </div>
      <div className="st-chips" role="group" aria-label="Filter the setups">
        {chips.map((chip) => <button
          key={chip.id}
          type="button"
          className={`st-chip${chip.group === "tool" ? " st-chip--tool" : ""}`}
          aria-pressed={filter === chip.id}
          onClick={() => setFilter(filter === chip.id ? "all" : chip.id)}
        >{chip.label}<span className="st-chip-n">{chip.count}</span></button>)}
      </div>
    </div> : null}
    <p className="st-library-count" role="status">{filtering ? `${shown.length} of ${cards.length}` : ""}</p>
    {navId ? <nav id={navId} tabIndex={-1} aria-label={navLabel}>{List}</nav> : List}
    {shown.length === 0 ? <div className="st-library-empty">
      <p>Nothing here matches. Try another word.</p>
      <button type="button" className="st-btn st-btn--ghost st-btn--sm" onClick={() => { setQuery(""); setFilter("all"); }}>Show everything</button>
    </div> : null}
  </div>;
}
