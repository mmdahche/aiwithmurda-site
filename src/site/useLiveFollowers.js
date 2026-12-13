import { useSyncExternalStore } from "react";

/*
  The live follower count in the site header and footer: one same-origin GET to /api/followers/live
  (the endpoint the OBS ticker already uses), again every minute while the tab is open and in front.
  Every component that shows the count shares the one request.
  Until the endpoint answers with a real total, nothing is shown: no number is ever made up.
*/
const REFRESH_MS = 60_000;

let data = null;
let timer = 0;
let inflight = null; // one request at a time, however many times load() is called meanwhile
const listeners = new Set();

async function fetchOnce() {
  try {
    const response = await fetch("/api/followers/live", { headers: { accept: "application/json" } });
    const json = response.ok ? await response.json() : null;
    const total = Number(json?.total);
    if (json?.ok && Number.isFinite(total) && total > 0) {
      const platforms = (Array.isArray(json.sources) ? json.sources : [])
        .filter((source) => source?.connected && source.label)
        .map((source) => source.label);
      data = { total, platforms };
      for (const listener of listeners) listener();
    }
  } catch {
    // Offline or not configured: keep the last count, or show none.
  }
}

function load() {
  window.clearTimeout(timer);
  if (!listeners.size || document.visibilityState === "hidden") return; // picked up again when the tab comes back
  if (inflight) return;
  inflight = fetchOnce().finally(() => {
    inflight = null;
    window.clearTimeout(timer);
    if (listeners.size) timer = window.setTimeout(load, REFRESH_MS);
  });
}

function onVisibility() {
  if (document.visibilityState === "visible") load();
}

function subscribe(listener) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisibility);
    load();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    }
  };
}

export function useLiveFollowers() {
  return useSyncExternalStore(subscribe, () => data, () => null);
}

export const formatCount = (n) => Number(n).toLocaleString("en-US");

// "Instagram, TikTok, YouTube and Twitch"
export const listPlatforms = (names = []) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
