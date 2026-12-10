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

describe("v0.6.24 Task D (W32): a zero-income year renders no bar — one fixed viewBox for every bar", () => {
  it("the bar svg viewBox is fixed 0 0 10 100 and a zero value draws a zero-height rect", async () => {
    const { RecoveryBars } = await import("../src/charts.js");
    const series = [
      { label: "Year 1", value: 0 },
      { label: "Year 2", value: 10 },
      { label: "Year 3", value: 5 },
    ];
    const { container } = render(<RecoveryBars series={series} peakFor={(v) => `${v}`} values={series.map((d) => `${d.value}`)} />);
    const svgs = Array.from(container.querySelectorAll("svg.recovery-bar-svg"));
    expect(svgs.map((s) => s.getAttribute("viewBox"))).toEqual(["0 0 10 100", "0 0 10 100", "0 0 10 100"]);
    const rects = Array.from(container.querySelectorAll("svg.recovery-bar-svg rect"));
    expect(rects[0].getAttribute("height")).toBe("0"); // the zero-income year: no bar
    expect(rects[1].getAttribute("height")).toBe("100");
    expect(rects[2].getAttribute("height")).toBe("50");
  });

  it("the deck recovery series keeps its true zero years (the renderer, not the model, was the defect)", () => {
    // the land newbuild's construction years collect nothing before the contracts start
    const inputs = landNewbuildProject();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const rec = deck.slides.find((s) => s.name === "recovery")!;
    expect(rec.chart!.data.some((d) => d.value === 0)).toBe(true);
    expect(rec.chart!.data.map((d) => d.value)).toEqual(result.yearly.map((y) => y.inflow));
  });
});

describe("v0.6.24 Task E (W33): the forced label indexes — first, last, peak, jump years — always render", () => {
  it("the deck model composes forcedLabels on the recovery and operations slots, never coverage", () => {
    const inputs = landNewbuildProject();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const rec = deck.slides.find((s) => s.name === "recovery")!;
    const ops = deck.slides.find((s) => s.name === "operations")!;
    const cov = deck.slides.find((s) => s.name === "coverage")!;
    for (const slot of [rec.chart!, ops.chart!]) {
      const n = slot.data.length;
      const peakIdx = slot.data.findIndex((d) => d.value === Math.max(...slot.data.map((x) => x.value)));
      const forced = slot.forcedLabels!;
      expect(forced).toContain(0);
      expect(forced).toContain(n - 1);
      expect(forced).toContain(peakIdx);
      for (let k = 1; k < n; k++) {
        if (slot.data[k].value > slot.data[k - 1].value) expect(forced).toContain(k); // every jump year
      }
      expect([...forced].sort((a, b) => a - b)).toEqual(forced); // composed sorted
    }
    expect(cov.chart!.forcedLabels).toBeUndefined();
  });

  it("screen: every forced index renders its year and value labels unthinned; print: the trace carries them", () => {
    const inputs = landNewbuildProject();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null, entryUnit: "thousands" }); // the loader-preset unit
    const rec = deck.slides.find((s) => s.name === "recovery")!;
    const step = Math.max(1, Math.ceil(rec.chart!.data.length / 12));
    const forced = new Set(rec.chart!.forcedLabels!);
    render(<App />);
    fireEvent.click(byAction("load-multi-lease-demo"));
    fireEvent.click(byAction("present"));
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    fireEvent.keyDown(window, { key: "ArrowRight" });
    const slide = document.querySelector('[data-slide-name="recovery"]') as HTMLElement;
    const yearLabels = Array.from(slide.querySelectorAll('[data-testid="bar-year-label"]')) as HTMLElement[];
    const valueLabels = Array.from(slide.querySelectorAll('[data-testid="bar-value-label"]')) as HTMLElement[];
    rec.chart!.data.forEach((_, k) => {
      if (forced.has(k)) {
        expect(yearLabels[k].getAttribute("data-thinned")).not.toBe("true");
        expect(yearLabels[k].textContent).toBe(rec.chart!.data[k].label);
        expect(valueLabels[k].getAttribute("data-thinned")).not.toBe("true");
        expect(valueLabels[k].textContent).toBe(rec.chart!.values![k]);
      } else if (k % step !== 0) {
        expect(yearLabels[k].getAttribute("data-thinned")).toBe("true");
      }
    });
    // print route: the same union prints on the recovery page
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    const ri = deck.slides.findIndex((s) => s.name === "recovery");
    const printed = trace.drawnFigures[ri].join("|");
    for (const k of rec.chart!.forcedLabels!) {
      expect(printed).toContain(rec.chart!.data[k].label);
      expect(printed).toContain(rec.chart!.values![k]);
    }
  });
});

describe("v0.6.24 Task F (W34): the scenario target labels are bound to their bar slots", () => {
  it("each label's inline left equals its bar's composed slot center, in both modes", async () => {
    const inputs = landNewbuildProject();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null, scenarioTargets: [6, 8, 10] });
    const scen = deck.slides.find((s) => s.name === "scenarios")!;
    const chart = scen.targetChart!;
    const n = chart.points.length;
    const slot = 100 / n;
    render(<App />);
    fireEvent.click(byAction("load-multi-lease-demo"));
    fireEvent.click(byAction("present"));
    // walk to the scenarios slide (the last one)
    for (let i = 0; i < 40; i++) fireEvent.keyDown(window, { key: "ArrowRight" });
    const labels = Array.from(document.querySelectorAll(".scenario-target-label")) as HTMLElement[];
    expect(labels.length).toBe(n);
    labels.forEach((el, i) => {
      expect(el.style.left).toBe(`${i * slot + slot / 2}%`);
      expect(el.style.width).toBe(`${slot}%`);
      expect(el.getAttribute("data-target-label")).toBe(chart.points[i].label);
    });
  });
});
