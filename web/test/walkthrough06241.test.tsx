// v0.6.24.1 Task B (W38's second layer): every surface that displays the achieved figure beside the
// flag displays the headline of record (the solve identity rate on the solve basis), the green rule
// renders ok only when the DISPLAYED figure meets the target, the yearly-aggregate estimate shows
// as the disclosed secondary, and the ambiguity note rides the headline surfaces.
import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import { deckSlides } from "../src/deck.js";
import { computeModel, displayedMeetsTarget, verdictSentence } from "../src/engine.js";
import { buildDeckPdf } from "../src/pdf.js";
import { blankProject } from "../src/state.js";
import type { ModelInputs } from "../../core/src/types.js";

const byAction = (v: string) => document.querySelector('[data-action="' + v + '"]') as HTMLElement;
const byNav = (v: string) => document.querySelector('[data-nav="' + v + '"]') as HTMLElement;

// The OOPSIE class of record (chunk 0): solved, monthly sign changes 5, yearly aggregate 1 —
// on main the headline read 4.51% beside a green flag.
const oopsieClass = (): ModelInputs => ({
  ...blankProject(),
  projectName: "OOPSIE-class",
  targetIrr: 5,
  costs: [
    { id: "c1", name: "capex yr1", category: "capex", amount: 20000000, startYear: 1, durationYears: 0, escalation: 0 },
    { id: "c2", name: "capex yr2", category: "capex", amount: 20000000, startYear: 2, durationYears: 0, escalation: 0 },
    { id: "c3", name: "capex yr3", category: "capex", amount: 20000000, startYear: 3, durationYears: 0, escalation: 0 },
  ],
  repayment: { graceYears: 0, termYears: 12, paymentsPerYear: 12, paymentEscalation: 0, balloon: 0, firstCollectionYear: 1 },
  funding: { rows: [{ id: "g1", label: "Grant A", kind: "grant", amount: 5000000, year: 1 }] },
});

describe("v0.6.24.1 Task B: the headline surfaces and the green rule", () => {
  it("the OOPSIE class: headline 5.00% (the target), secondary 4.51%, green rule true; the verdict names the displayed rate", () => {
    const inputs = oopsieClass();
    const result = computeModel(inputs);
    expect(result.goalBasis).toBe("solve");
    expect(result.achievedIrr).toBeCloseTo(0.05, 9);
    expect(result.achievedYearlyIrr).toBeCloseTo(0.04511890499232607, 12);
    expect(displayedMeetsTarget(result, inputs.targetIrr)).toBe(true);
    expect(verdictSentence(result, inputs.targetIrr)).toContain("meets the target by construction");
    expect(verdictSentence(result, inputs.targetIrr)).toContain("5%");
  });

  it("the deck tiles: ok tone by the green rule, the secondary and the shortened ambiguity note ride the tile, print trace carries them", () => {
    const inputs = oopsieClass();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const deal = deck.slides.find((s) => s.name === "deal")!;
    const tile = deal.tiles!.find((t) => t.label === "Achieved IRR")!;
    expect(tile.value).toBe("5.00% vs 5.00% target"); // the deal tile names the displayed rate against the target
    expect(tile.tone).toBe("ok");
    expect(tile.disclosure).toContain("the yearly-aggregate estimate reads 4.51%");
    expect(tile.disclosure).toContain("alternates 5 times");
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    const di = deck.slides.findIndex((s) => s.name === "deal");
    const printed = trace.drawnFigures[di].join("|");
    expect(printed).toContain("5.00% vs 5.00% target");
    expect(printed).toContain("the yearly-aggregate estimate reads 4.51%");
  });

  it("the app surfaces: answer band ok with the secondary chip, appraisal rows, the hurdle ball at the displayed rate", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo")); // the shore-power program: solved, target 6
    fireEvent.click(byNav("results"));
    const band = document.querySelector('[data-testid="answer-band"]') as HTMLElement;
    expect(band.className).toContain("tone-ok");
    expect(document.querySelector('[data-testid="yearly-estimate-note"]')?.textContent).toContain("the yearly-aggregate estimate reads 6.05%");
    fireEvent.click(byNav("appraisal"));
    expect(document.querySelector('[data-stat="achievedIrr"]')?.textContent).toBe("6%");
    expect(document.querySelector('[data-stat="achievedYearlyIrr"]')?.textContent).toBe("6.05%");
    fireEvent.click(byAction("present"));
    const hurdle = document.querySelector('[data-testid="hurdle-achieved-dot"]') as HTMLElement;
    expect(hurdle.className).toContain("tone-ok"); // the green rule on the displayed 6.00%
  });

  it("the green rule never renders ok when the displayed figure misses: an achieved-basis fixture below target reads bad", () => {
    const inputs: ModelInputs = { ...blankProject(), targetIrr: 20, costs: [{ id: "c1", name: "capex", category: "capex", amount: 10000000, startYear: 1, durationYears: 0, escalation: 0 }], repayment: { ...blankProject().repayment, collectionsOverrides: { 1: 500000, 2: 500000, 3: 500000 } } };
    const result = computeModel(inputs);
    expect(result.goalBasis).toBe("achieved");
    expect(displayedMeetsTarget(result, inputs.targetIrr)).toBe(false);
    const deck = deckSlides(inputs, result, { startYear: null });
    const deal = deck.slides.find((s) => s.name === "deal")!;
    expect(deal.tiles!.find((t) => t.label === "Achieved IRR")!.tone).toBe("bad");
  });
});
