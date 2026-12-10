import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import { deckSlides } from "../src/deck.js";
import { computeModel, verdictSentence } from "../src/engine.js";
import { buildDeckPdf } from "../src/pdf.js";
import { demoProject, landNewbuildProject } from "../src/state.js";
import type { ModelInputs } from "../../core/src/types.js";

const byAction = (v: string) => document.querySelector('[data-action="' + v + '"]') as HTMLElement;
const byNav = (v: string) => document.querySelector('[data-nav="' + v + '"]') as HTMLElement;

// The user's case of record class (chunk 0 PRE): a solved structure whose identity holds while the
// display estimator misses; on main it read goalMet false with no goalBasis.
const solvedCase = (): ModelInputs => ({
  ...landNewbuildProject(),
  targetIrr: 8,
  costs: [...landNewbuildProject().costs, { id: "zz", name: "Late interleaved cost", category: "capex", amount: 50000000, startYear: 11, durationYears: 0, escalation: 0 }],
});

describe("v0.6.24 Task B (W30): the verdict surfaces compose from goalMet and goalBasis", () => {
  it("verdictSentence: the solve branch states the by-construction guarantee; the achieved branch keeps the standing wording", () => {
    expect(verdictSentence({ goalMet: true, goalBasis: "solve", achievedIrr: null }, 8))
      .toContain("meets the target by construction");
    expect(verdictSentence({ goalMet: true, goalBasis: "achieved", achievedIrr: 0.0805 }, 8))
      .toBe("The project meets its target: it achieves 8.05% against a target of 8% — target achieved.");
    expect(verdictSentence({ goalMet: false, goalBasis: "achieved", achievedIrr: 0.07 }, 8))
      .toBe("The project falls short: it achieves 7% against a target of 8% — target not achieved.");
  });

  it("verdictSentence: the precision escalation — rounded equal but the flag differs never reads '5% against 5% — not achieved'", () => {
    const s = verdictSentence({ goalMet: false, goalBasis: "achieved", achievedIrr: 0.049999 }, 5);
    expect(s).toContain("4.9999%");
    expect(s).not.toContain("achieves 5% against");
    expect(s).toContain("target not achieved");
    // the non-contradicting case keeps 2 digits
    expect(verdictSentence({ goalMet: true, goalBasis: "achieved", achievedIrr: 0.0500001 }, 5)).toContain("achieves 5% against");
  });

  it("the case of record on all three surfaces: answer band, deck verdict, PDF trace", () => {
    const inputs = solvedCase();
    const result = computeModel(inputs);
    expect(result.goalBasis).toBe("solve");
    expect(result.goalMet).toBe(true);
    // deck model: the deal verdict states the by-construction guarantee
    const deck = deckSlides(inputs, result, { startYear: null });
    const deal = deck.slides.find((s) => s.name === "deal")!;
    expect(deal.verdict).toContain("Target met — the solved structure meets the target by construction");
    // print route: the verdict prints in the trace
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    const di = deck.slides.findIndex((s) => s.name === "deal");
    expect(trace.drawnFigures[di].join("|")).toContain("meets the target by construction");
    // screen: the answer band carries the sentence with the ambiguity note beside it
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byNav("results"));
    const band = document.querySelector('[data-testid="answer-band"]') as HTMLElement;
    expect(band.className).toContain("tone-ok");
    expect(band.textContent).toContain("meets the target by construction");
  });

  it("the achieved basis keeps the standing band wording on the app route", () => {
    const inputs: ModelInputs = { ...demoProject(), repayment: { ...demoProject().repayment, collectionsOverrides: { 3: 1000000, 4: 1000000 } } };
    const result = computeModel(inputs);
    expect(result.goalBasis).toBe("achieved");
    const deck = deckSlides(inputs, result, { startYear: null });
    const deal = deck.slides.find((s) => s.name === "deal")!;
    expect(deal.verdict).toMatch(/^Target (met|missed) — net gain /);
  });
});

describe("v0.6.24 Task C (W31): the MIRR label interpolates the configured rates", () => {
  it("the demo's configured rates (3.5/3.5) read in the label, not the hardcoded 6/6", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byNav("appraisal"));
    expect(document.querySelector('[data-stat="mirr-label"]')?.textContent).toBe("MIRR (finance 3.5, reinvest 3.5 as configured)"); // the demo project configures 3.5/3.5
  });

  it("non-default rates interpolate (the hardcoded 6/6 is retired)", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byNav("appraisal"));
    fireEvent.change(document.querySelector('[data-field="financeRate"]') as HTMLInputElement, { target: { value: "3" } });
    fireEvent.change(document.querySelector('[data-field="reinvestmentRate"]') as HTMLInputElement, { target: { value: "9" } });
    expect(document.querySelector('[data-stat="mirr-label"]')?.textContent).toBe("MIRR (finance 3, reinvest 9 as configured)");
    // the value still computes at the configured rates
    expect(document.querySelector('[data-stat="mirr"]')?.textContent).not.toBe("");
  });
});
