import React from "react";
import { ArrowRight } from "lucide-react";
import { safetyPage, safetySections } from "../data/safety.js";
import { StageBand } from "../site/Stage.jsx";
import { ReelWall } from "../site/ReelWall.jsx";
import { withBlanks } from "../site/PromptPlate.jsx";
import { SetupSection, focusAfterJump, useHashJump } from "../site/SetupSection.jsx";

// /safety: the Claude Duet safety steps (the SAFETY keyword in ManyChat links here). The address stays
// exactly /safety (the ManyChat SAFETY flow points at it). Same look as /steps: five step covers on top,
// then one section per step with its prompt, links and the catch. The steps keep their numbers 01 to 05,
// because the text refers to them ("the rules in step 04"). All words come from src/data/safety.js.

// The words of each step title that get the caption box on its cover.
const coverWord = { know: "turning on", folders: "folder", apps: "few apps", rules: "rules", watch: "way back" };

const stepCards = safetySections.map((s, i) => ({
  id: s.id,
  kind: "step",
  keyword: "STEP",
  n: i + 1,
  title: s.title,
  hl: coverWord[s.id],
  tools: [],
  job: "safety",
  meta: [`${s.steps.length} points`, s.prompts.length ? `${s.prompts.length} prompt` : null].filter(Boolean).join(" · "),
  href: `#${s.id}`,
  search: "",
}));

const titleWithAccent = (title) => {
  const word = "safety";
  const at = title.indexOf(word);
  return at < 0 ? title : <>{title.slice(0, at)}<em className="st-em">{word}</em>{title.slice(at + word.length)}</>;
};

export function SafetyPage() {
  useHashJump();

  return <main className="st-page st-stepspage st-safetypage" id="main-content">
    <StageBand className="st-pagehero" aria-labelledby="safety-title">
      <div className="st-wrap st-pagehero-in">
        <p className="st-kicker st-pill">{withBlanks("Free. Five steps, one prompt to copy.")}</p>
        <h1 className="st-h1 st-h1--page" id="safety-title">{titleWithAccent(safetyPage.title)}</h1>
        <p className="st-lede">{withBlanks(safetyPage.lede)}</p>
      </div>
    </StageBand>

    <div className="st-section st-section--wall">
      <div className="st-wrap" onClick={(event) => {
        // A step cover jumps to its section; keyboard focus follows the jump.
        const link = event.target.closest?.("a[href^='#']");
        if (link && link.closest("#safety-list")) focusAfterJump(`${link.getAttribute("href").slice(1)}-title`)();
      }}>
        <ReelWall cards={stepCards} navId="safety-list" navLabel="The steps" controls={false} columns={5} />
        <p className="st-note">{safetyPage.note}</p>
      </div>
    </div>

    {safetySections.map((s, i) => <SetupSection
      key={s.id}
      section={s}
      index={i}
      total={safetySections.length}
      kicker="Duet safety"
      listId="safety-list"
    />)}

    <div className="st-wrap st-end">
      <a className="st-btn st-btn--lg" href="/steps">More free setups <ArrowRight className="st-i" aria-hidden="true" /></a>
    </div>
  </main>;
}
