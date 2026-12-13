import React, { useEffect } from "react";
import { ArrowUp, ArrowUpRight, Play } from "lucide-react";
import { PromptPlate } from "./PromptPlate.jsx";

/*
  Shared by /steps and /safety: one section per setup or step, with its steps, prompt plates,
  links and "The catch", plus the deep-link handling the ManyChat links rely on (/steps#stock).
*/

const pad2 = (n) => String(n).padStart(2, "0");

// After the browser's own jump to a #fragment, move keyboard focus there too (Safari and Firefox leave it behind).
export const focusAfterJump = (targetId) => () => {
  window.requestAnimationFrame(() => document.getElementById(targetId)?.focus({ preventScroll: true }));
};

// A link or reload with #section: the browser looks for the section before React draws it, so jump
// after mount, and once more when the fonts arrive (they shift the page by a few lines).
export function useHashJump() {
  useEffect(() => {
    let id = "";
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return undefined;
    }
    if (!id) return undefined;
    if (!document.getElementById(id)) return undefined;
    let landedAt = 0;
    const go = () => {
      document.getElementById(id)?.scrollIntoView();
      landedAt = window.scrollY;
    };
    go();
    // Keyboard focus follows the jump, like the jump and back links (only when the section has a title).
    document.getElementById(`${id}-title`)?.focus({ preventScroll: true });
    // Fonts and the live count arrive after the first jump and shift the page a little. For two seconds,
    // jump again whenever the page changes size, unless the visitor has scrolled away in the meantime.
    // Any touch, click, key or wheel from the visitor ends it at once (they are in charge from then on).
    let done = false;
    const stay = () => { if (done) return; if (Math.abs(window.scrollY - landedAt) < 2) go(); else stop(); };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(stay) : null;
    observer?.observe(document.body);
    document.fonts?.ready.then(stay).catch(() => {});
    const timer = window.setTimeout(() => stop(), 2000);
    const handsOn = ["pointerdown", "keydown", "wheel", "touchstart"];
    handsOn.forEach((type) => window.addEventListener(type, stop, { capture: true, passive: true }));
    function stop() {
      done = true;
      observer?.disconnect();
      window.clearTimeout(timer);
      handsOn.forEach((type) => window.removeEventListener(type, stop, { capture: true }));
    }
    return stop;
  }, []);
}

function LinkList({ links }) {
  return <ul className="st-links" role="list">{links.map((l) => {
    // a short last word and the arrow stay together, so the arrow never wraps onto a line of its own;
    // a long last word (a web address) is left free to wrap so it cannot run past the edge
    const last = l.label.slice(l.label.lastIndexOf(" ") + 1);
    const cut = last.length <= 20 ? l.label.length - last.length : l.label.length;
    return <li key={l.href}>
      <a className="st-link" href={l.href} target="_blank" rel="noopener noreferrer">{l.label.slice(0, cut)}<span className="st-link-tail">{l.label.slice(cut)}<ArrowUpRight className="st-i" aria-hidden="true" /></span><span className="mx-sr"> (opens in a new tab)</span></a>
    </li>;
  })}</ul>;
}

export function SetupSection({ section, index, total, kicker, tools, listId, onPlay, playLabel }) {
  const s = section;
  return <section className="st-setup" id={s.id} aria-labelledby={`${s.id}-title`}>
    <div className="st-wrap st-setup-in">
      <header className="st-setup-head">
        <p className="st-kicker"><span className="st-kicker-n">{pad2(index + 1)}<span> / {pad2(total)}</span></span>{kicker}</p>
        <h2 className="st-h2 st-setup-title" id={`${s.id}-title`} tabIndex={-1}>{s.title}</h2>
        {tools?.length || onPlay ? <div className="st-setup-meta">
          {tools?.length ? <p className="st-setup-tools">{tools.join(" · ")}</p> : null}
          {onPlay ? <button type="button" className="st-btn st-btn--ghost st-btn--sm" aria-haspopup="dialog" onClick={(event) => onPlay(event.currentTarget)}><Play className="st-i" aria-hidden="true" />{playLabel}<span className="mx-sr">: {s.title}</span></button> : null}
        </div> : null}
      </header>
      <ol className="st-steps" role="list">{s.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <div className="st-setup-side">
        {s.prompts.map((p, n) => <PromptPlate key={p.label} label={p.label} text={p.text} scope={`${s.id}/${n}`} sectionTitle={s.title} primary={n === 0} />)}
        {s.links?.length ? <LinkList links={s.links} /> : null}
        {s.catches?.length ? <div className="st-catch">
          <p className="st-catch-h">The catch</p>
          <ul role="list">{s.catches.map((c) => <li key={c}>{c}</li>)}</ul>
        </div> : null}
      </div>
      <p className="st-back"><a className="st-link" href={`#${listId}`} aria-describedby={`${s.id}-title`} onClick={focusAfterJump(listId)}><ArrowUp className="st-i" aria-hidden="true" /><span>Back to the list</span></a></p>
    </div>
  </section>;
}
