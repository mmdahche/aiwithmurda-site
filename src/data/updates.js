/*
  "What's new" on the home page: what shipped on aiwithmurda.com, newest first.
  Dates are the real ship dates (the commits that put each one live). Add a line when something ships;
  never add one for something that isn't live yet.
*/
export const updates = [
  { date: "2026-12-12", tag: "New", title: "My Claude Duet safety steps", body: "Five steps, one prompt to copy.", href: "/safety" },
  { date: "2026-11-27", tag: "New", title: "Free AI setups from my videos", body: "Eight setups from my how-to videos, with every prompt.", href: "/steps" },
  { date: "2026-11-24", tag: "Free", title: "The Muse Control Kit is free", body: "Free. You get it through Whop.", href: "/tools/musekit" },
  { date: "2026-11-16", tag: "Launch", title: "The Muse Control Kit", body: "For Facebook Marketplace sellers.", href: "/tools/musekit" },
];

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// "2026-12-12" -> "Dec 12" (no time zone math: the date is a plain calendar day)
export const shortDate = (iso) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${months[m - 1]} ${d}`;
};
