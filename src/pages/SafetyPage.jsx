import React, { useEffect } from "react";
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight } from "lucide-react";
import { PanelHead, pad2 } from "../components/site/Panel.jsx";
import { safetyPage, safetySections } from "../data/safety.js";
import { CopyBox, focusAfterJump, withBlanks } from "./StepsPage.jsx";

// /safety: the Claude Duet safety steps (the SAFETY keyword in ManyChat links here).
// Same look as /steps: a jump list on top, then one panel per step with its prompt, links and the catch.

export function SafetyPage() {
  // A link or reload with #section: jump after mount, and once more when the fonts arrive (as /steps does).
  useEffect(() => {
    let id = "";
    try {
      id = decodeURIComponent(window.location.hash.slice(1));
    } catch {
      return undefined;
    }
    if (!id) return undefined;
    let alive = true;
    const go = () => document.getElementById(id)?.scrollIntoView();
    go();
    document.getElementById(`${id}-title`)?.focus({ preventScroll: true });
    const landedAt = window.scrollY;
    document.fonts?.ready.then(() => { if (alive && Math.abs(window.scrollY - landedAt) < 2) go(); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  return <main className="mx mx-page mx-stepspage" id="main-content">
    <section className="mx-hero" aria-labelledby="safety-title">
      <div className="mx-container mx-panel">
        <PanelHead label="SAFETY"><span className="mx-desc-pre">Free / </span>Claude Duet</PanelHead>
        <div className="mx-steps-intro">
          <p className="mx-chip"><span className="mx-chip-dot" aria-hidden="true" /><span>{withBlanks("Free. Five steps, one prompt to copy.")}</span></p>
          <h1 className="mx-display mx-display--lg" id="safety-title">{safetyPage.title}</h1>
          <p className="mx-lede">{withBlanks(safetyPage.lede)}</p>
        </div>
        <nav className="mx-steps-jump" id="safety-list" tabIndex={-1} aria-label="The steps">
          <ol role="list">{safetySections.map((s, i) => <li key={s.id}>
            <a href={`#${s.id}`} onClick={focusAfterJump(`${s.id}-title`)}>
              <span className="mx-count">{pad2(i + 1)}</span>
              <span className="mx-steps-jump-name">{s.title}</span>
              <ArrowDown className="mx-i mx-steps-jump-go" aria-hidden="true" />
            </a>
          </li>)}</ol>
        </nav>
        <p className="mx-text mx-steps-note">{safetyPage.note}</p>
      </div>
    </section>

    {safetySections.map((s, i) => <section className="mx-steps-section" id={s.id} key={s.id} aria-labelledby={`${s.id}-title`}>
      <div className="mx-container mx-panel">
        <PanelHead n={i + 1} total={safetySections.length}><span className="mx-desc-pre">Step / </span>Duet safety</PanelHead>
        <h2 className="mx-display mx-steps-title" id={`${s.id}-title`} tabIndex={-1}>{s.title}</h2>
        <div className={s.prompts.length ? "mx-steps-body" : "mx-steps-body mx-steps-body--solo"}>
          <ol className="mx-steps-list" role="list">{s.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          {s.prompts.length ? <div className="mx-steps-prompts">
            {s.prompts.map((p, n) => <CopyBox key={p.label} label={p.label} text={p.text} sectionTitle={s.title} primary={n === 0} />)}
          </div> : null}
          {s.links?.length ? <ul className="mx-steps-links" role="list">{s.links.map((l) => {
            // keep a short last word with the arrow, so the arrow never wraps onto a line of its own
            const last = l.label.slice(l.label.lastIndexOf(" ") + 1);
            const cut = last.length <= 20 ? l.label.length - last.length : l.label.length;
            return <li key={l.href}>
              <a className="mx-link" href={l.href} target="_blank" rel="noopener noreferrer">{l.label.slice(0, cut)}<span className="mx-steps-link-tail">{l.label.slice(cut)}<ArrowUpRight className="mx-i" aria-hidden="true" /></span><span className="mx-sr"> (opens in a new tab)</span></a>
            </li>;
          })}</ul> : null}
          {s.catches?.length ? <div className="mx-steps-catch">
            <p className="mx-eyebrow mx-steps-catch-head">The catch</p>
            <ul role="list">{s.catches.map((c) => <li key={c}>{c}</li>)}</ul>
          </div> : null}
          <p className="mx-steps-back"><a className="mx-link" href="#safety-list" aria-describedby={`${s.id}-title`} onClick={focusAfterJump("safety-list")}><ArrowUp className="mx-i" aria-hidden="true" /><span>Back to the list</span></a></p>
        </div>
      </div>
    </section>)}

    <div className="mx-container mx-steps-end">
      <div className="mx-actions"><a className="mx-btn mx-btn--lg" href="/steps">More free setups <ArrowRight className="mx-i" aria-hidden="true" /></a></div>
    </div>
  </main>;
}
