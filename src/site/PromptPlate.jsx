import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, Copy, PencilLine } from "lucide-react";
import { copyPlainText } from "../lib/copyPlainText.js";
import { BLANK, blankFields, clearBlanks, fillText, parseBlanks, setBlank, useBlanks } from "./blanks.js";

/*
  The prompt plate: the cream card a prompt sits on, like the prompt cards in the reels.
  The "[brackets]" can be filled in right on the plate. What you type appears inside the prompt as you go,
  and Copy copies the prompt with your words in it. Blanks you leave empty stay as written.
  The words of the prompt itself always come from steps.js / safety.js, unchanged.
*/

const COPIED_MS = 1800;
const COPY_HINT = "Press and hold the text, then tap Copy.";
// A short chip is glued to the punctuation mark after it, so "." or "," never starts a line on its own.
const TRAIL = /^[.,;:!?)]/;

// Ledes and chips that mention "[brackets]": the bracket drawn as a small chip. Rendering only.
export const withBlanks = (text) => {
  const parts = text.split(BLANK);
  return parts.map((part, i) => {
    if (i % 2 === 0) return i > 0 && parts[i - 1].length <= 22 && TRAIL.test(part) ? part.slice(1) : part;
    const chip = <span key={i} className="st-blank">{part}</span>;
    const next = parts[i + 1] || "";
    return part.length <= 22 && TRAIL.test(next) ? <span key={i} className="st-keep">{chip}{next[0]}</span> : chip;
  });
};

// One "COPIED." word slam for the whole page, in the reel caption style. Screen readers get the
// plate's own status line instead, so this stays hidden from them.
export function CopySlam() {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let timer = 0;
    const onCopied = () => {
      window.clearTimeout(timer);
      setShown((n) => n + 1);
      timer = window.setTimeout(() => setShown(0), 1100);
    };
    window.addEventListener("aiwm:copied", onCopied);
    return () => {
      window.removeEventListener("aiwm:copied", onCopied);
      window.clearTimeout(timer);
    };
  }, []);
  if (!shown) return null;
  return <div className="st-slam" aria-hidden="true"><span key={shown}>Copied.</span></div>;
}

function promptBody(parsed, current) {
  const out = [];
  parsed.forEach((part, i) => {
    if (typeof part === "string") {
      const prev = parsed[i - 1];
      // the first character was already drawn glued to the chip before it
      out.push(prev && typeof prev !== "string" && TRAIL.test(part) && shownText(prev, current).length <= 22 ? part.slice(1) : part);
      return;
    }
    const value = (current[part.key] || "").trim();
    const shown = value || part.raw;
    const chip = <span key={i} className={value ? "st-blank is-filled" : "st-blank"}>{shown}</span>;
    const next = parsed[i + 1];
    out.push(typeof next === "string" && shown.length <= 22 && TRAIL.test(next) ? <span key={i} className="st-keep">{chip}{next[0]}</span> : chip);
  });
  return out;
}
const shownText = (part, current) => (current[part.key] || "").trim() || part.raw;

export function PromptPlate({ label, text, scope, sectionTitle, primary = false }) {
  const current = useBlanks();
  const parsed = useMemo(() => parseBlanks(text, scope), [text, scope]);
  const fields = useMemo(() => blankFields(parsed), [parsed]);
  const [status, setStatus] = useState("idle"); // idle | copied | failed
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const textRef = useRef(null);
  const buttonRef = useRef(null);
  const id = useId();
  const filled = fields.filter((field) => (current[field.key] || "").trim()).length;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    window.clearTimeout(timer.current);
    let ok = false;
    try {
      ok = await copyPlainText(fillText(parsed, current));
    } catch {
      ok = false;
    }
    // The fallback copy path focuses a hidden field and removes it: give focus back to the button.
    if (document.activeElement === document.body) buttonRef.current?.focus({ preventScroll: true });
    if (ok) {
      setStatus("copied");
      window.dispatchEvent(new CustomEvent("aiwm:copied"));
      window.clearTimeout(timer.current); // a double tap resolves twice: drop the first timer
      timer.current = window.setTimeout(() => setStatus("idle"), COPIED_MS);
      return;
    }
    // Copy was blocked (common inside in-app browsers): select the prompt so one more step copies it.
    const selection = window.getSelection?.();
    if (selection && textRef.current) selection.selectAllChildren(textRef.current);
    setStatus("failed");
  };

  const copied = status === "copied";
  return <figure className="st-plate">
    <figcaption className="st-plate-head">
      <span className="st-plate-label">{label}</span>
      <button type="button" ref={buttonRef} className={`st-btn st-btn--sm${primary ? "" : " st-btn--ink"}`} onClick={copy}>
        {copied ? <Check className="st-i" aria-hidden="true" /> : <Copy className="st-i" aria-hidden="true" />}
        <span>{copied ? "Copied" : "Copy"}</span>
        <span className="mx-sr">, {label}, {sectionTitle}</span>
      </button>
    </figcaption>
    {status === "failed" ? <p className="st-plate-hint" aria-hidden="true">{COPY_HINT}</p> : null}
    <pre className="st-plate-text" ref={textRef}>{promptBody(parsed, current)}</pre>
    {fields.length ? <div className="st-fill">
      <button type="button" className="st-fill-toggle" aria-expanded={open} aria-controls={`${id}-fill`} onClick={() => setOpen((v) => !v)}>
        <PencilLine className="st-i" aria-hidden="true" />
        <span>{open ? "Hide the blanks" : `Fill in the ${fields.length === 1 ? "blank" : `${fields.length} blanks`}`}</span>
        {filled ? <span className="st-fill-count">{filled}/{fields.length}</span> : null}
        <span className="mx-sr">, {label}</span>
      </button>
      <div className="st-fill-form" id={`${id}-fill`} hidden={!open}>
        {fields.map((field, n) => {
          const fieldId = `${id}-f${n}`;
          const long = /^\[paste\b/i.test(field.raw);
          const common = {
            id: fieldId,
            value: current[field.key] || "",
            onChange: (event) => setBlank(field.key, event.target.value),
            autoComplete: "off",
            spellCheck: long,
          };
          return <div className={long || field.label.length > 34 ? "st-field st-field--wide" : "st-field"} key={field.key}>
            <label htmlFor={fieldId}>{field.label}</label>
            {long ? <textarea rows={3} {...common} /> : <input type="text" enterKeyHint="done" {...common} />}
          </div>;
        })}
        <p className="st-fill-note">
          <span>Your words stay in this browser. Copy puts them in the prompt.</span>
          {filled ? <button type="button" className="st-linkbtn" onClick={() => clearBlanks(fields.map((field) => field.key))}>Clear<span className="mx-sr"> the blanks, {label}</span></button> : null}
        </p>
      </div>
    </div> : null}
    <span role="status" className="mx-sr">{copied ? "Copied" : status === "failed" ? COPY_HINT : ""}</span>
  </figure>;
}
