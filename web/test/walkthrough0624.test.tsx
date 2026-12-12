import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import { deckSlides } from "../src/deck.js";
import { computeModel, deckMoneyForDisplay, verdictSentence } from "../src/engine.js";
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

describe("v0.6.24 Task G (W35): the deal slide's signed per-year cashflow row", () => {
  it("the deck composes the signed series once from result.yearly — the full span, inflow minus cost", () => {
    const inputs = landNewbuildProject();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const deal = deck.slides.find((s) => s.name === "deal")!;
    const bars = deal.summaryCharts!.find((c) => c.kind === "bars")!;
    expect(bars.signed).toBe(true);
    expect(bars.data.map((d) => d.value)).toEqual(result.yearly.map((y) => y.inflow - y.cost));
    expect(bars.data.length).toBe(result.yearly.length); // the full span from the project start
    expect(bars.data.some((d) => d.value < 0)).toBe(true); // the early cost years are negative
    expect(bars.kicker).toBe("The yearly cash flow by component"); // v0.6.24.1 Task D re-anchor
  });

  it("screen: negative years render below the axis, positive value labels above, negative below; print: the trace carries the signed values", () => {
    const inputs = landNewbuildProject();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null, entryUnit: "thousands" });
    const deal = deck.slides.find((s) => s.name === "deal")!;
    const bars = deal.summaryCharts!.find((c) => c.kind === "bars")!;
    render(<App />);
    fireEvent.click(byAction("load-multi-lease-demo"));
    fireEvent.click(byAction("present"));
    const dealEl = document.querySelector('[data-slide-name="deal"]') as HTMLElement;
    const cf = dealEl.querySelector('[data-testid="cashflow-bars"]') as HTMLElement;
    expect(cf).toBeTruthy();
    const cols = Array.from(cf.querySelectorAll("[data-cashflow-column]")) as HTMLElement[];
    expect(cols.length).toBe(bars.data.length);
    // v0.6.24.1 Task D re-anchor: a both-nonzero year signs "both" (components drawn, net never);
    // single-direction years keep "above"/"below".
    const both = cols.filter((c) => c.getAttribute("data-signed") === "both");
    expect(both.length).toBe(bars.inflows!.filter((iv, k) => iv > 0 && bars.costs![k] > 0).length);
    const below = cols.filter((c) => c.getAttribute("data-signed") === "below");
    expect(below.length).toBe(bars.data.filter((_, k) => bars.inflows![k] === 0 && bars.costs![k] > 0).length);
    // a negative year's value label sits in the below slot, a positive year's in the above slot
    const negIdx = bars.data.findIndex((d) => d.value < 0);
    const posIdx = bars.data.findIndex((d) => d.value > 0);
    const step = Math.max(1, Math.ceil(bars.data.length / 12));
    const forced = new Set(bars.forcedLabels ?? []);
    const shown = (k: number) => k % step === 0 || forced.has(k);
    // v0.6.24.1 Task D: a both-nonzero year seats its components (inflow above, cost below); a
    // single-direction year seats the net value in its slot.
    const seatOf = (k: number, slot: "above" | "below") => {
      const both = bars.inflows![k] > 0 && bars.costs![k] > 0;
      if (slot === "above") return both ? bars.inflowValues![k] : bars.values![k];
      return both ? bars.costValues![k] : bars.values![k];
    };
    if (shown(negIdx)) expect(cols[negIdx].querySelector('[data-testid="cashflow-value-below"]')?.textContent).toBe(seatOf(negIdx, "below"));
    if (shown(posIdx)) expect(cols[posIdx].querySelector('[data-testid="cashflow-value-above"]')?.textContent).toBe(seatOf(posIdx, "above"));
    // print route: the signed values and year labels land in the deal page's trace
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    const di = deck.slides.findIndex((s) => s.name === "deal");
    const printed = trace.drawnFigures[di].join("|");
    for (const d of bars.data) expect(printed).toContain(d.label);
    const negVal = bars.values![negIdx];
    expect(printed).toContain(negVal);
  });
});

describe("v0.6.24 Task H (W36): the grids render every year column, two bands on overflow", () => {
  // a 27-year span: the base program's 23 years extended by an evaluated lease running to year 27
  const fixture27 = (): ModelInputs => ({
    ...landNewbuildProject(),
    contracts: [...(landNewbuildProject().contracts ?? []), { id: "k27", label: "Horizon extension lease", startYear: 8, termYears: 19, paymentsPerYear: 12, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "evaluated" as const, reinvestments: [] }],
  });

  it("a 27-year fixture composes 27 year columns and the screen segments into two bands, each with header and totals", async () => {
    const inputs = fixture27();
    const result = computeModel(inputs);
    expect(result.yearly.length).toBe(27);
    const deck = deckSlides(inputs, result, { startYear: null });
    for (const name of ["grid-cost", "grid-collections"]) {
      const slide = deck.slides.find((s) => s.name === name)!;
      expect(slide.grid!.years.length).toBe(27);
      expect(slide.grid!.rows.every((r) => r.amounts.length === 27)).toBe(true);
    }
    // screen: the loaded multi-lease demo (23 years) also overflows — two bands, every column, no thinning
    const demoInputs = landNewbuildProject();
    const demoDeck = deckSlides(demoInputs, computeModel(demoInputs), { startYear: null });
    const demoYears = demoDeck.slides.find((s) => s.name === "grid-cost")!.grid!.years.length;
    render(<App />);
    fireEvent.click(byAction("load-multi-lease-demo"));
    fireEvent.click(byAction("present"));
    for (let i = 0; i < 40; i++) fireEvent.keyDown(window, { key: "ArrowRight" }); // the appendix slides
    const grids = Array.from(document.querySelectorAll('[data-testid="deck-grid"]')) as HTMLElement[];
    expect(grids.length).toBe(2);
    for (const g of grids) {
      const bands = Array.from(g.querySelectorAll("[data-grid-band]")) as HTMLElement[];
      expect(bands.length).toBe(2); // overflow: first half on top, second half below
      const headerCells = (b: HTMLElement) => Array.from(b.querySelectorAll("thead th")).filter((th) => th.textContent !== "Line" && th.textContent !== "Total");
      expect(headerCells(bands[0]).length + headerCells(bands[1]).length).toBe(demoYears); // EVERY year column renders
      for (const b of bands) expect(b.querySelectorAll("[data-grid-totals]").length).toBe(1); // totals repeated per band
      expect(g.querySelectorAll("[data-thinned]").length).toBe(0); // the thinning is retired
    }
  });

  it("print: every year label and every cell value lands in the grid pages' trace (no skipping)", () => {
    const inputs = fixture27();
    const result = computeModel(inputs);
    const deck = deckSlides(inputs, result, { startYear: null });
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    for (const name of ["grid-cost", "grid-collections"]) {
      const slide = deck.slides.find((s) => s.name === name)!;
      const gi = deck.slides.findIndex((s) => s.name === name);
      const printed = trace.drawnFigures[gi].join("|");
      for (const y of slide.grid!.years) expect(printed).toContain(y);
      for (const r of slide.grid!.rows) {
        for (let k = 0; k < 27; k++) {
          const a = r.amounts[k];
          expect(printed).toContain(a === 0 ? "\u2014" : r.values[k]);
        }
      }
    }
  });
});

describe("v0.6.24 Task I (W37): the events-strip semantics on a multi-contract fixture with an overlapping start", () => {
  it("each contract's start jump is its own collections-grid row's amount at the start year; both overlapping starts seat; ends at the last payment year", () => {
    const inputs = landNewbuildProject(); // k1 and k2 both start in year 3 — the overlapping start
    const result = computeModel(inputs);
    const deal = deckSlides(inputs, result, { startYear: null }).slides.find((s) => s.name === "deal")!;
    const starts = (deal.events ?? []).filter((e) => e.kind === "contract-start");
    expect(starts.length).toBe(2);
    expect(starts.every((e) => e.year === 3)).toBe(true); // the overlapping start year seats both events
    for (const c of result.contractsInfo ?? []) {
      const ownRow = result.collectionsGrid.find((r) => r.kind === "contract" && r.id === c.id)!;
      const ev = starts.find((e) => e.label.includes(c.label))!;
      const jump = ownRow.amounts[c.startYear - 1];
      expect(ev.value).toContain(`+${deckMoneyForDisplay(jump, (inputs.currency ?? "NOK") as "NOK", "ones")}`);
      const end = (deal.events ?? []).find((e) => e.kind === "contract-end" && e.label.includes(c.label))!;
      expect(end.year).toBe(Math.ceil((c.endMonth - 12 / c.paymentsPerYear) / 12));
      // and the end is NOT one spacing past the last payment year
      expect(end.year).toBeLessThanOrEqual(Math.ceil(c.lastCollectionMonth / 12));
    }
  });
});

describe("v0.6.24 Task J (W32): the book-grid horizon note", () => {
  it("the app's book grid carries the horizon-end note", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byNav("detail")); // the Read > Detail view carries the book grid
    const book = document.querySelector('[data-testid="book-grid"]') as HTMLElement;
    expect(book.querySelector('[data-testid="book-horizon-note"]')?.textContent)
      .toBe("At the horizon end the remaining book does not enter the cash flows when the residual is zero.");
  });
});
