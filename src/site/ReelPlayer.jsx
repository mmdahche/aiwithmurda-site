import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, X } from "lucide-react";
import { CopySlam, PromptPlate } from "./PromptPlate.jsx";
import { Floor } from "./Stage.jsx";

/*
  The reel player: a setup played like a reel, one beat per screen. Each step, then each prompt
  (fill in the blanks and copy, right there), then the catch. Segmented bars on top like Stories.
  Nothing advances by itself: Next, the arrow keys, a swipe, or a tap on a bar moves on.

  Built on <dialog> (showModal), so focus stays inside and Escape closes it. The phone's back gesture
  closes it too (one history entry while it is open). Focus goes back to the card that opened it.
*/

const pad2 = (n) => String(n).padStart(2, "0");

function beatsFor(section) {
  return [
    ...section.steps.map((text, i) => ({ type: "step", text, n: i + 1, of: section.steps.length })),
    ...section.prompts.map((prompt, i) => ({ type: "prompt", prompt, i })),
    { type: "catch", catches: section.catches || [], links: section.links || [] },
  ];
}

function announce(beat, at, total) {
  const pos = `${at + 1} of ${total}. `;
  if (beat.type === "step") return `${pos}Step ${beat.n}: ${beat.text}`;
  if (beat.type === "prompt") return `${pos}Prompt: ${beat.prompt.label}`;
  return `${pos}The catch: ${beat.catches.join(" ")}`;
}

export function ReelPlayer({ card, onClose, fullHref }) {
  const dialogRef = useRef(null);
  const pushed = useRef(false);
  const swipe = useRef(null);
  const [at, setAt] = useState(0);
  const section = card?.section;
  const beats = useMemo(() => (section ? beatsFor(section) : []), [section]);
  const last = beats.length - 1;

  const close = useCallback(() => {
    // Opened with a history entry: going back closes it (the popstate handler below calls onClose).
    if (pushed.current && window.history.state?.aiwmPlayer) {
      window.history.back();
      return;
    }
    onClose();
  }, [onClose]);

  // Open: show the dialog, lock the page behind it, add one history entry for the back gesture.
  useEffect(() => {
    if (!card) return undefined;
    setAt(0);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    document.documentElement.classList.add("st-locked");
    window.history.pushState({ ...(window.history.state || {}), aiwmPlayer: card.id }, "");
    pushed.current = true;
    const onPop = () => {
      pushed.current = false;
      onClose();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      document.documentElement.classList.remove("st-locked");
      if (dialog?.open) dialog.close();
    };
  }, [card, onClose]);

  const go = useCallback((next) => setAt(Math.max(0, Math.min(last, next))), [last]);

  const onKeyDown = (event) => {
    const typing = event.target instanceof HTMLElement && /^(INPUT|TEXTAREA)$/.test(event.target.tagName);
    if (typing) return;
    if (event.key === "ArrowRight") { event.preventDefault(); go(at + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); go(at - 1); }
  };

  // Swipe left or right on the beat (touch only; never while selecting text in a field).
  const onPointerDown = (event) => {
    if (event.pointerType !== "touch" || event.target.closest("input, textarea, button, a")) return;
    swipe.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(at + (dx < 0 ? 1 : -1));
  };

  if (!card) return <dialog ref={dialogRef} className="st-player" aria-label="Setup player" />;
  const beat = beats[at];

  return <dialog
    ref={dialogRef}
    className="st-player"
    aria-labelledby="st-player-title"
    onCancel={(event) => { event.preventDefault(); close(); }}
    onClick={(event) => { if (event.target === dialogRef.current) close(); }}
    onKeyDown={onKeyDown}
  >
    <div className="st-player-frame">
      <span className="st-player-glow" aria-hidden="true" />
      <Floor className="st-floor--player" />
      <div className="st-player-bars">
        {beats.map((b, i) => <button
          key={i}
          type="button"
          className={i < at ? "is-done" : i === at ? "is-now" : ""}
          aria-current={i === at ? "step" : undefined}
          onClick={() => go(i)}
        ><span /><span className="mx-sr">Part {i + 1} of {beats.length}</span></button>)}
      </div>
      <header className="st-player-head">
        <div>
          <p className="st-player-kicker">{section.video}</p>
          <h2 className="st-player-title" id="st-player-title">{section.title}</h2>
        </div>
        <button type="button" className="st-player-close" onClick={close} aria-label="Close"><X className="st-i" aria-hidden="true" /></button>
      </header>

      <div className="st-player-stage" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className={`st-beat st-beat--${beat.type}`} key={`${card.id}-${at}`}>
          {beat.type === "step" ? <>
            <p className="st-beat-k">Step {pad2(beat.n)}<span> / {pad2(beat.of)}</span></p>
            <p className="st-beat-text">{beat.text}</p>
          </> : null}
          {beat.type === "prompt" ? <>
            <p className="st-beat-k st-beat-k--dark">{section.prompts.length > 1 ? `Prompt ${beat.i + 1} of ${section.prompts.length}` : "The prompt"}</p>
            <PromptPlate label={beat.prompt.label} text={beat.prompt.text} scope={`${section.id}/${beat.i}`} sectionTitle={section.title} primary />
          </> : null}
          {beat.type === "catch" ? <>
            <p className="st-catch-h">The catch</p>
            <ul className="st-beat-list">{beat.catches.map((c) => <li key={c}>{c}</li>)}</ul>
            {beat.links.length ? <ul className="st-links">{beat.links.map((l) => <li key={l.href}>
              <a className="st-link" href={l.href} target="_blank" rel="noopener noreferrer">{l.label}<ArrowUpRight className="st-i" aria-hidden="true" /><span className="mx-sr"> (opens in a new tab)</span></a>
            </li>)}</ul> : null}
            {fullHref ? <a className="st-link st-player-full" href={fullHref}>Open the full setup<ArrowRight className="st-i" aria-hidden="true" /></a> : null}
          </> : null}
        </div>
      </div>

      <footer className="st-player-nav">
        <button type="button" className="st-btn st-btn--ghost st-btn--sm" onClick={() => go(at - 1)} disabled={at === 0}><ArrowLeft className="st-i" aria-hidden="true" />Back</button>
        <span className="st-player-pos" aria-hidden="true">{pad2(at + 1)} / {pad2(beats.length)}</span>
        {at < last
          ? <button type="button" className="st-btn st-btn--sm" onClick={() => go(at + 1)}>Next<ArrowRight className="st-i" aria-hidden="true" /></button>
          : <button type="button" className="st-btn st-btn--sm" onClick={close}>Done<Check className="st-i" aria-hidden="true" /></button>}
      </footer>
      <p className="mx-sr" aria-live="polite">{announce(beat, at, beats.length)}</p>
      {/* The page's own slam sits under the dialog (the dialog is in the top layer), so the player has one too. */}
      <CopySlam />
    </div>
  </dialog>;
}

// Holds which card is playing, and the card that opened it (focus goes back there on close).
export function usePlayer() {
  const [card, setCard] = useState(null);
  const opener = useRef(null);
  const play = useCallback((next, from) => {
    opener.current = from || document.activeElement;
    setCard(next);
  }, []);
  const stop = useCallback(() => {
    setCard(null);
    const el = opener.current;
    window.requestAnimationFrame(() => el?.focus?.({ preventScroll: true }));
  }, []);
  return { card, play, stop };
}
