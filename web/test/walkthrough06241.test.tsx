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

describe("v0.6.24.1 Tasks C+D: the zero line, the minimum tick, and the component composition", () => {
  it("Task D: the deck slot carries the component series equal to result.yearly; a both-nonzero year draws green-above plus red-below and never the net; the labels seat the components", async () => {
    const inputs = oopsieClass();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const bars = deck.slides.find((s) => s.name === "deal")!.summaryCharts!.find((c) => c.kind === "bars")!;
    // the reconciliation: the components are the engine-emitted yearly inflow and cost, consumed never recomputed
    expect(bars.inflows).toEqual(result.yearly.map((y) => y.inflow));
    expect(bars.costs).toEqual(result.yearly.map((y) => y.cost));
    expect(bars.kicker).toBe("The yearly cash flow by component");
    // the construction years (grant in, capex out) are composition years in the forced set
    const compYears = bars.inflows!.map((iv, k) => iv > 0 && bars.costs![k] > 0);
    expect(compYears.some(Boolean)).toBe(true);
    compYears.forEach((b, k) => { if (b) expect(bars.forcedLabels).toContain(k); });
    // render the deal slot's renderer directly from the one deck model
    const { CashflowBars } = await import("../src/charts.js");
    const { container } = render(<CashflowBars series={bars.data} values={bars.values} forced={bars.forcedLabels} inflows={bars.inflows} costs={bars.costs} inflowValues={bars.inflowValues} costValues={bars.costValues} />);
    const cols = Array.from(container.querySelectorAll("[data-cashflow-column]")) as HTMLElement[];
    compYears.forEach((b, k) => {
      if (!b) return;
      expect(cols[k].getAttribute("data-signed")).toBe("both");
      const inflowBar = cols[k].querySelector('[data-cashflow-bar="inflow"]') as SVGRectElement;
      const costBar = cols[k].querySelector('[data-cashflow-bar="cost"]') as SVGRectElement;
      expect(inflowBar).toBeTruthy();
      expect(costBar).toBeTruthy();
      expect(parseFloat(inflowBar.getAttribute("height")!)).toBeGreaterThan(0);
      expect(parseFloat(costBar.getAttribute("height")!)).toBeGreaterThan(0);
      // the net bar never draws in a both year: exactly the two component rects
      expect(cols[k].querySelectorAll("rect").length).toBe(2);
    });
    // the component labels seat: inflow above, cost below
    const k0 = compYears.findIndex(Boolean);
    expect(cols[k0].querySelector('[data-testid="cashflow-value-above"]')?.textContent).toBe(bars.inflowValues![k0]);
    expect(cols[k0].querySelector('[data-testid="cashflow-value-below"]')?.textContent).toBe(bars.costValues![k0]);
  });

  it("Task C: one full-width continuous zero line spans the chart; a near-zero year renders the minimum tick, never a full bar; print carries the component values in the trace", async () => {
    const { CashflowBars } = await import("../src/charts.js");
    const inputs = oopsieClass();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const bars = deck.slides.find((s) => s.name === "deal")!.summaryCharts!.find((c) => c.kind === "bars")!;
    // screen: exactly one zero-line element spanning the grid; no per-column axis lines remain
    const { container } = render(<CashflowBars series={bars.data} values={bars.values} forced={bars.forcedLabels} inflows={bars.inflows} costs={bars.costs} inflowValues={bars.inflowValues} costValues={bars.costValues} />);
    const zeroLines = container.querySelectorAll('[data-testid="cashflow-zero-line"]');
    expect(zeroLines.length).toBe(1);
    expect((zeroLines[0] as HTMLElement).style.top).toMatch(/px$/);
    expect(container.querySelectorAll("svg.cashflow-bar-svg line").length).toBe(0); // the per-column segments retired
    // the minimum tick: a near-zero year (tiny net) renders a floor-height bar, not a full one
    const nearZero = [{ label: "Year 1", value: 1 }, { label: "Year 2", value: 1000000 }] as { label: string; value: number }[];
    const r2 = render(<CashflowBars series={nearZero} values={["1", "1 000 000"]} inflows={[1, 1000000]} costs={[0, 0]} />);
    const rect = r2.container.querySelector('[data-cashflow-bar="inflow"]') as SVGRectElement;
    const h = parseFloat(rect.getAttribute("height")!);
    expect(h).toBe(2); // the honest floor
    expect(h).toBeLessThan(100); // never a full bar
    // print: the component values land in the deal page's trace
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    const di = deck.slides.findIndex((s) => s.name === "deal");
    const printed = trace.drawnFigures[di].join("|");
    const k0 = bars.inflows!.findIndex((iv, k) => iv > 0 && bars.costs![k] > 0);
    expect(printed).toContain(bars.inflowValues![k0]);
    expect(printed).toContain(bars.costValues![k0]);
  });
});

describe("v0.6.24.1 Task E (W40): the deal slide reads as rows", () => {
  it("screen: tiles full width, the deal-at-a-glance row (hurdle + events), the cashflow at full slide width — no side-by-side seating", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    const dealEl = document.querySelector('[data-slide-name="deal"]') as HTMLElement;
    const charts = dealEl.querySelector('[data-testid="summary-charts"]') as HTMLElement;
    const glance = charts.querySelector('[data-testid="deal-glance"]') as HTMLElement;
    expect(glance).toBeTruthy();
    expect(glance.querySelector('[data-summary-chart="hurdle"]')).toBeTruthy();
    expect(glance.querySelector('[data-testid="deal-events"]')).toBeTruthy(); // the events strip seats with the glance row
    const cashflowRow = charts.querySelector('[data-summary-chart="bars"]') as HTMLElement;
    expect(cashflowRow.className).toContain("deal-cashflow-row");
    expect(cashflowRow.querySelector('[data-testid="cashflow-bars"]')).toBeTruthy();
    // rows, not columns: the cashflow row is a direct child following the glance row
    const kids = Array.from(charts.children).map((c) => (c as HTMLElement).getAttribute("data-testid") ?? (c as HTMLElement).getAttribute("data-summary-chart"));
    expect(kids).toEqual(["deal-glance", "bars"]);
  });
});
