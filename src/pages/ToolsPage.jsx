import React from "react";
import { ArrowRight } from "lucide-react";
import { tools } from "../data/tools.js";
import { StageBand } from "../site/Stage.jsx";

/*
  /tools: every tool on the site, from src/data/tools.js. Each card is one link to the tool's own page,
  on the cream card from the reels. One tool today: a lone card is laid out wide, so it reads as a feature.
*/
export function ToolsPage() {
  return <main className="st-page st-toolspage" id="main-content">
    <StageBand className="st-pagehero" aria-labelledby="tools-title">
      <div className="st-wrap st-pagehero-in">
        <p className="st-kicker st-pill">Tools / All tools</p>
        <h1 className="st-h1 st-h1--page" id="tools-title">Tools</h1>
        <p className="st-lede">Digital tools and setup kits. Each one has its own page with what's inside, the price and the questions.</p>
      </div>
    </StageBand>
    <section className="st-section st-section--tight" aria-label="All tools">
      <div className="st-wrap">
        <ul className="st-toolgrid" role="list">{tools.map((tool) => <li key={tool.slug}>
          <a className="st-toolcard" href={tool.href} aria-labelledby={`tool-${tool.slug}-name tool-${tool.slug}-price tool-${tool.slug}-go`} aria-describedby={`tool-${tool.slug}-summary`}>
            <span className="st-toolcard-media"><img src={tool.image} alt="" width="1600" height="900" /></span>
            <span className="st-toolcard-body">
              <span className="st-toolcard-meta">{tool.audience}</span>
              <h2 className="st-toolcard-name" id={`tool-${tool.slug}-name`}>{tool.name}</h2>
              <span className="st-toolcard-summary" id={`tool-${tool.slug}-summary`}>{tool.summary}</span>
              <span className="st-price-row">
                <span className="st-ticker st-ticker--price" id={`tool-${tool.slug}-price`}><span className="st-ticker-tag">{tool.billing || tool.price}</span><span className="st-ticker-bar">{tool.billing ? tool.price : tool.priceDetail}</span></span>
              </span>
              <span className="st-btn st-btn--dark st-toolcard-go" id={`tool-${tool.slug}-go`}>{tool.cta} <ArrowRight className="st-i" aria-hidden="true" /></span>
            </span>
          </a>
        </li>)}</ul>
      </div>
    </section>
  </main>;
}
