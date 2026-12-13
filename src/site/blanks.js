import { useSyncExternalStore } from "react";

/*
  Fill-in blanks for the prompts on /steps, /safety and the home page.

  A prompt's "[brackets]" become fields. What a visitor types is kept in this browser only (localStorage),
  so a store name typed once shows up in every prompt that asks for it. Nothing is sent anywhere.

  Keys:
  - a bracket that names one thing ("[store name]", "[item]") is shared across prompts, keyed by its text;
  - a bracket that repeats inside one prompt ("[step]" three times, the seven "[ ]" days), or one that asks
    you to paste something ("[paste the review]"), belongs to that prompt and that spot only.
*/

const STORAGE_KEY = "aiwm-blanks-v1";
export const BLANK = /(\[[^\]\n]*\])/g;

function load() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

let values = typeof window === "undefined" ? {} : load();
const listeners = new Set();

function save() {
  try {
    const kept = Object.fromEntries(Object.entries(values).filter(([, value]) => value));
    if (Object.keys(kept).length) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or storage off: the fields still work for this visit.
  }
}

function emit() {
  for (const listener of listeners) listener();
}

export function setBlank(key, value) {
  values = { ...values, [key]: value };
  save();
  emit();
}

export function clearBlanks(keys) {
  const next = { ...values };
  for (const key of keys) delete next[key];
  values = next;
  save();
  emit();
}

function subscribe(listener) {
  listeners.add(listener);
  // Another tab changed the saved blanks: pick them up.
  const onStorage = (event) => {
    if (event.key !== STORAGE_KEY) return;
    values = load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useBlanks() {
  return useSyncExternalStore(subscribe, () => values, () => values);
}

const words = (text) => text.replace(/[^\p{L}\p{N}.]+/gu, " ").trim().split(/\s+/).filter(Boolean);

/*
  Splits a prompt into text and blanks. Each blank gets:
  raw: the bracket as written ("[item]"), key: where its value is stored, label: the field's label.
  `scope` names the prompt ("stock/0") so its own blanks never mix with another prompt's.
*/
export function parseBlanks(text, scope) {
  const parts = text.split(BLANK);
  const counts = {};
  for (let i = 1; i < parts.length; i += 2) counts[parts[i]] = (counts[parts[i]] || 0) + 1;
  const seen = {};
  return parts.map((part, i) => {
    if (i % 2 === 0) return part;
    const inner = part.slice(1, -1).trim();
    seen[part] = (seen[part] || 0) + 1;
    const own = counts[part] > 1 || !inner || /^paste\b/i.test(inner);
    // Context for a blank that repeats or says nothing on its own: the words just before it on its line.
    let label = inner;
    if (counts[part] > 1 || !inner) {
      const before = parts[i - 1].split("\n").pop();
      const lead = words(before).slice(-1).join(" ");
      label = [lead, inner].filter(Boolean).join(" ") || `Blank ${seen[part]}`;
    }
    return {
      raw: part,
      key: own ? `${scope}|${part}|${seen[part]}` : part.toLowerCase(),
      label: label.charAt(0).toUpperCase() + label.slice(1),
    };
  });
}

// The unique fields of a parsed prompt, in reading order.
export function blankFields(parsed) {
  const fields = [];
  const keys = new Set();
  for (const part of parsed) {
    if (typeof part === "string" || keys.has(part.key)) continue;
    keys.add(part.key);
    fields.push(part);
  }
  return fields;
}

// The text that gets copied: every filled blank replaced by what the visitor typed, the rest left as written.
export function fillText(parsed, current) {
  return parsed.map((part) => (typeof part === "string" ? part : (current[part.key] || "").trim() || part.raw)).join("");
}
