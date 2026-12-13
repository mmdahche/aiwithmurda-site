import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { StageBand } from "../site/Stage.jsx";
import { INSTAGRAM_URL, InstagramIcon, YOUTUBE_URL, YouTubeIcon } from "../site/SiteShell.jsx";

// How the files came to exist: the four stops of the story, as a strip of reel name straps.
const route = ["A store", "Inventory", "Point of sale", "These files"];

const elsewhere = [
  { name: "YouTube", meta: "Channel", href: YOUTUBE_URL, Icon: YouTubeIcon },
  { name: "Instagram", meta: "@aiwithmurda", href: INSTAGRAM_URL, Icon: InstagramIcon },
];

export function AboutMurad() {
  return <main className="st-page st-about" id="main-content">
    <StageBand className="st-pagehero st-about-hero" aria-labelledby="about-title">
      <div className="st-wrap st-about-grid">
        <div className="st-about-head">
          <p className="st-kicker st-pill">Retail. Inventory. Point of sale.</p>
          <h1 className="st-h1 st-h1--page" id="about-title">I'm Murad.<br />I build around<br /><em className="st-em">real</em> problems.</h1>
        </div>

        <figure className="st-about-photo">
          <img src="/images/murad.jpg" alt="Murad Dahche" width="1080" height="1080" fetchPriority="high" />
          <figcaption className="st-ticker st-about-strap"><span className="st-ticker-tag">Murad Dahche</span><span className="st-ticker-bar">@aiwithmurda</span></figcaption>
        </figure>

        <div className="st-about-copy">
          <p className="st-lede">I run a retail business. My interest in AI started with something practical: making inventory easier to manage.</p>
          <p className="st-text">The deeper I got into inventory software, the clearer it became that point of sale needed to be part of the picture. That's the kind of work I use Claude Code and Codex for: breaking down a business problem, building a small piece, and checking it.</p>
          <p className="st-text">Everything here is a setup you can adapt. They're tools to help you do the work, not a promise that AI will run a business for you.</p>
          <div className="st-actions">
            <a className="st-btn st-btn--lg" href="/tools">See what I've packaged <ArrowRight className="st-i" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </StageBand>

    <section className="st-section st-section--tight" aria-label="I started with a store. Then I started building.">
      <div className="st-wrap">
        <figure className="st-route">
          <ol className="st-route-stops" role="list">{route.map((stop, index) => <li key={stop} className={index === route.length - 1 ? "is-now" : ""}>
            <span className="st-route-n">{String(index + 1).padStart(2, "0")}</span>
            <span className="st-route-name">{stop}</span>
          </li>)}</ol>
          <figcaption className="st-route-cap">I started with a store. Then I started building.</figcaption>
        </figure>
      </div>
    </section>

    <section className="st-section" aria-labelledby="about-pace-title">
      <div className="st-wrap st-about-pace">
        <div className="st-about-pace-copy">
          <p className="st-kicker">Self-paced. Your own projects.</p>
          <h2 className="st-h2" id="about-pace-title">Build at your <br />own <em className="st-em">pace.</em></h2>
          <p className="st-text">I started sharing my work through a 60-day streaming challenge. Life didn't follow the schedule. The work, and the useful things that came out of it, still matter.</p>
          <p className="st-text">This site is the home for those tools. You don't need to stream, build in public, or follow my schedule to use them.</p>
        </div>

        <ul className="st-about-links" role="list">{elsewhere.map(({ name, meta, href, Icon }) => <li key={href}>
          <a href={href}>
            <span className="st-about-link-icon" aria-hidden="true"><Icon /></span>
            <span className="st-about-link-name">{name}</span>
            <span className="st-about-link-meta">{meta}</span>
            <ArrowUpRight className="st-i st-about-link-go" aria-hidden="true" />
          </a>
        </li>)}</ul>
      </div>
    </section>
  </main>;
}
