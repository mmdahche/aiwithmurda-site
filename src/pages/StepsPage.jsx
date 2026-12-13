import React from "react";
import { ArrowRight } from "lucide-react";
import { stepsPage, stepsSections } from "../data/steps.js";
import { setupCards } from "../data/library.js";
import { StageBand } from "../site/Stage.jsx";
import { ReelWall } from "../site/ReelWall.jsx";
import { ReelPlayer, usePlayer } from "../site/ReelPlayer.jsx";
import { withBlanks } from "../site/PromptPlate.jsx";
import { SetupSection, useHashJump } from "../site/SetupSection.jsx";

// /steps: the free setups behind the how-to reels (the STEPS keyword in ManyChat links here).
// The wall of reel covers on top (tap one and it plays step by step), then one section per video:
// steps, prompts you can fill in and copy, links, and the catch. Deep links (/steps#stock) still land
// on the section. All words come from src/data/steps.js.

const titleWithAccent = (title) => {
  const word = "videos";
  const at = title.lastIndexOf(word);
  return at < 0 ? title : <>{title.slice(0, at)}<em className="st-em">{word}</em>{title.slice(at + word.length)}</>;
};

export function StepsPage() {
  useHashJump();
  const player = usePlayer();

  return <main className="st-page st-stepspage" id="main-content">
    <StageBand className="st-pagehero" aria-labelledby="steps-title">
      <div className="st-wrap st-pagehero-in">
        <p className="st-kicker st-pill">{withBlanks("Free. Copy, paste, change the [brackets].")}</p>
        <h1 className="st-h1 st-h1--page" id="steps-title">{titleWithAccent(stepsPage.title)}</h1>
        <p className="st-lede">{withBlanks(stepsPage.lede)}</p>
      </div>
    </StageBand>

    <div className="st-section st-section--wall">
      <div className="st-wrap">
        <ReelWall cards={setupCards} onPlay={player.play} navId="steps-list" navLabel="Pick your video" columns={4} />
        <p className="st-note">{stepsPage.note}</p>
      </div>
    </div>

    {stepsSections.map((s, i) => {
      const card = setupCards.find((c) => c.id === s.id);
      return <SetupSection
        key={s.id}
        section={s}
        index={i}
        total={stepsSections.length}
        kicker={s.video}
        tools={card?.tools}
        listId="steps-list"
        onPlay={card ? (from) => player.play(card, from) : undefined}
        playLabel="Play it"
      />;
    })}

    {/* One next step after the eighth setup, like every other page: the tools. */}
    <div className="st-wrap st-end">
      <a className="st-btn st-btn--lg" href="/tools">See my tools <ArrowRight className="st-i" aria-hidden="true" /></a>
    </div>

    <ReelPlayer card={player.card} onClose={player.stop} />
  </main>;
}
