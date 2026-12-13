import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { featuredTool } from "../data/tools.js";
import { libraryCards, libraryCounts } from "../data/library.js";
import { shortDate, updates } from "../data/updates.js";
import { ReelFrame, StageBand } from "../site/Stage.jsx";
import { ReelWall } from "../site/ReelWall.jsx";
import { ReelPlayer, usePlayer } from "../site/ReelPlayer.jsx";
import { withBlanks } from "../site/PromptPlate.jsx";
import { INSTAGRAM_URL } from "../site/SiteShell.jsx";

/*
  Home page in the Stage look (Dec 2026): the site opens like one of the reels.
  1. The stage: the headline, and Murad on the grid floor with the big-word captions.
  2. The library: every setup as a reel cover, with search and filters. A setup plays right here.
  3. The free kit on the cream card.  4. What's new, with real ship dates.  5. The story.
  The tools come from tools.js, the setups from steps.js and safety.js, the dates from updates.js.
*/

export function StorefrontHome() {
  const player = usePlayer();

  return <main className="st-page st-home" id="main-content">
    <StageBand className="st-hero" aria-labelledby="hero-title">
      <div className="st-wrap st-hero-grid">
        <div className="st-hero-copy">
          <p className="st-kicker st-pill">Practical AI tools</p>
          <h1 className="st-h1" id="hero-title">Download it. <br />Make it <em className="st-em">yours.</em></h1>
          <p className="st-lede">{withBlanks("Every setup from my how-to videos, free. Find the video you came from, copy the prompt, and change the parts in [brackets] to fit your store.")}</p>
          <div className="st-actions">
            <a className="st-btn st-btn--lg" href="#library">Find your video <ArrowRight className="st-i" aria-hidden="true" /></a>
            <a className="st-btn st-btn--lg st-btn--ghost" href={featuredTool.href}>See the kit</a>
          </div>
          <a className="st-ticker st-ticker--link" href="/safety"><span className="st-ticker-tag">New</span><span className="st-ticker-bar">My Claude Duet safety steps <ArrowRight className="st-i" aria-hidden="true" /></span></a>
        </div>
        <ReelFrame />
      </div>
    </StageBand>

    <section className="st-section" id="library" aria-labelledby="library-title">
      <div className="st-wrap">
        <div className="st-section-head">
          <p className="st-kicker">The library <span className="st-kicker-dim">{libraryCounts.setups} setups · {libraryCounts.guides} safety guide · {libraryCounts.kits} free kit</span></p>
          <h2 className="st-h2" id="library-title">Find the <em className="st-em">video</em> you came from.</h2>
          <p className="st-text">Tap a setup and it plays step by step, like the reel. The prompts are ready to copy.</p>
        </div>
        <ReelWall cards={libraryCards} onPlay={player.play} />
      </div>
    </section>

    <section className="st-section st-section--tight" id="featured" aria-labelledby="featured-title">
      <div className="st-wrap">
        <div className="st-kit">
          <div className="st-kit-copy">
            <p className="st-kicker st-kicker--ink">Featured tool</p>
            <h2 className="st-h2" id="featured-title">{featuredTool.name}</h2>
            <p className="st-kit-aud">{featuredTool.audience}</p>
            <p className="st-text">{featuredTool.summary}</p>
            <p className="st-price-row"><span className="st-ticker st-ticker--price"><span className="st-ticker-tag">{featuredTool.billing || featuredTool.price}</span><span className="st-ticker-bar">{featuredTool.billing ? featuredTool.price : featuredTool.priceDetail}</span></span></p>
            <div className="st-actions"><a className="st-btn st-btn--lg st-btn--dark" href={featuredTool.href}>{featuredTool.cta} <ArrowRight className="st-i" aria-hidden="true" /></a></div>
          </div>
          <figure className="st-kit-media"><img src={featuredTool.image} alt={featuredTool.imageAlt} width="1600" height="900" /></figure>
        </div>
      </div>
    </section>

    <section className="st-section st-section--tight" id="new" aria-labelledby="new-title">
      <div className="st-wrap st-log-wrap">
        <div className="st-section-head">
          <p className="st-kicker">Build log</p>
          <h2 className="st-h2" id="new-title">What's <em className="st-em">new</em></h2>
        </div>
        <ol className="st-log" role="list">{updates.map((u) => <li key={`${u.date}-${u.title}`}>
          <a href={u.href}>
            <time dateTime={u.date}>{shortDate(u.date)}</time>
            <span className="st-log-main"><span className="st-log-tag">{u.tag}</span><span className="st-log-title">{u.title}</span><span className="st-log-body">{u.body}</span></span>
            <ArrowRight className="st-i st-log-go" aria-hidden="true" />
          </a>
        </li>)}</ol>
      </div>
    </section>

    <section className="st-section" id="murad" aria-labelledby="story-title">
      <div className="st-wrap">
        <div className="st-story">
          <p className="st-kicker">The person behind the files</p>
          <h2 className="st-h2" id="story-title">I started with a store. <br />Then I started <em className="st-em">building.</em></h2>
          <p className="st-text">I wanted better ways to manage inventory. That led me into building business software with AI, and then into point of sale: the missing piece that connects the work.</p>
          <div className="st-actions">
            <a className="st-btn st-btn--ghost" href="/about">More about Murad <ArrowRight className="st-i" aria-hidden="true" /></a>
            <a className="st-btn st-btn--ghost" href={INSTAGRAM_URL}>Instagram <ArrowUpRight className="st-i" aria-hidden="true" /></a>
          </div>
        </div>
      </div>
    </section>

    <ReelPlayer card={player.card} onClose={player.stop} fullHref={player.card ? player.card.href : undefined} />
  </main>;
}
