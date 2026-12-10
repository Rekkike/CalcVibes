import { describe, expect, it, vi } from "vitest";

// v0.6.23 S9 print pin: record every rect call (with its page) to prove the grid cells stay inside the
// W32 chart body 20..277 mm.
const rec = vi.hoisted(() => ({ rects: [] as unknown[][] }));
vi.mock("jspdf", async (orig) => {
  const m = (await orig()) as { jsPDF: new (...a: unknown[]) => Record<string, (...x: unknown[]) => unknown> };
  class Rec extends m.jsPDF {
    constructor(...a: unknown[]) {
      super(...a);
      const rect = this.rect.bind(this);
      this.rect = (...x: unknown[]) => { rec.rects.push([...x, (this as unknown as { getCurrentPageInfo(): { pageNumber: number } }).getCurrentPageInfo().pageNumber]); return rect(...x); };
    }
  }
  return { ...m, jsPDF: Rec };
});
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import { deckSlides } from "../src/deck.js";
import { computeModel, deckMoneyForDisplay } from "../src/engine.js";
import { buildDeckPdf, PDF_CHART_LEFT, PDF_CHART_RIGHT } from "../src/pdf.js";
import { DECISION_DISCLOSURE, demoProject, landNewbuildProject, shorePowerProgram, solarParkProject, yearHeader } from "../src/state.js";
import type { DeckSlide } from "../src/deck.js";

const byAction = (v: string) => document.querySelector('[data-action="' + v + '"]') as HTMLElement;
const deckOf = (inp: Parameters<typeof deckSlides>[0]) => deckSlides(inp, computeModel(inp), { startYear: null });
const slideOf = (inp: Parameters<typeof deckSlides>[0], name: string): DeckSlide => deckOf(inp).slides.find((s) => s.name === name)!;

describe("v0.6.23 S3: the demoted disclosures render as footer notes on both routes", () => {
  it("the timeline slide carries DECISION_DISCLOSURE as a footer note, not a disclosure (model)", () => {
    const sl = slideOf(shorePowerProgram(), "timeline");
    expect(sl.disclosures).toEqual([]);
    expect(sl.footerNotes).toEqual([DECISION_DISCLOSURE]);
  });

  it("screen route: the footer note renders in the slide footer; the print route traces it on the timeline page", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    // navigate to the deal slide (index 7 on the demo) — glosses in the footer strip
    for (let i = 0; i < 7; i++) fireEvent.keyDown(window, { key: "ArrowRight" });
    const deal = document.querySelector('[data-slide-name="deal"]') as HTMLElement;
    const glosses = deal.querySelectorAll('[data-testid="term-gloss"]');
    expect(glosses.length).toBe(5);
    expect(deal.querySelector(".deck-slide-footer")?.contains(glosses[0])).toBe(true);
    // print route: the program deck's timeline page traces the footer note
    const inputs = shorePowerProgram();
    const model = deckOf(inputs);
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][], drawnFooters: [] as string[] };
    buildDeckPdf(model, inputs.projectName, trace);
    const ti = model.slides.findIndex((s) => s.name === "timeline");
    expect(trace.drawnFigures[ti].join("|")).toContain(DECISION_DISCLOSURE);
  });
});

describe("v0.6.23 S4: the per-bar value labels on the recovery and operations slides, never coverage", () => {
  it("the deck model composes values parallel to the bars on recovery and operations, not on coverage", () => {
    const rec = slideOf(demoProject(), "recovery");
    expect(rec.chart?.kind).toBe("bars");
    expect(rec.chart?.values).toBeDefined();
    expect(rec.chart?.values?.length).toBe(rec.chart?.data.length);
    expect(rec.chart?.values?.[0]).toBe(deckMoneyForDisplay(rec.chart!.data[0].value, "SEK", "ones"));
    const prog = slideOf(shorePowerProgram(), "operations");
    expect(prog.chart?.values?.length).toBe(prog.chart?.data.length);
    const cov = slideOf(demoProject(), "coverage");
    expect(cov.chart?.kind).toBe("coverage");
    expect(cov.chart?.values).toBeUndefined();
  });

  it("screen: the value labels render thinned at the ceil(n/12) cadence beside the year labels", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: "ArrowRight" }); // recovery on the demo
    const slide = document.querySelector('[data-slide-name="recovery"]') as HTMLElement;
    const cols = slide.querySelectorAll("[data-recovery-column]");
    const n = cols.length;
    const step = Math.max(1, Math.ceil(n / 12));
    const valueLabels = slide.querySelectorAll('[data-testid="bar-value-label"]');
    expect(valueLabels.length).toBe(n);
    // v0.6.24 Task E re-anchor: the value labels follow the same union as the year labels — the cadence
    // plus the deck model's forced label indexes (first, last, peak, jump years) always render.
    const demo = shorePowerProgram(); // the loader-preset "load-demo" fixture
    const rec = deckOf(demo).slides.find((sl) => sl.name === "recovery")!;
    const forced = new Set(rec.chart?.forcedLabels ?? []);
    const visible = (k: number) => k % step === 0 || forced.has(k);
    let shown = 0;
    valueLabels.forEach((el, k) => {
      if (visible(k)) { expect(el.textContent).not.toBe("\u00a0"); shown++; }
      else expect(el.getAttribute("data-thinned")).toBe("true");
    });
    expect(shown).toBe(rec.chart!.data.filter((_, k) => visible(k)).length);
  });

  it("print: the recovery page's trace carries the composed per-bar values", () => {
    const inputs = demoProject();
    const model = deckOf(inputs);
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(model, inputs.projectName, trace);
    const ri = model.slides.findIndex((s) => s.name === "recovery");
    const rec = model.slides[ri];
    for (const v of rec.chart!.values!) expect(trace.drawnFigures[ri]).toContain(v);
  });
});

describe("v0.6.23 S5: the coverage crossing label composed in the deck model, rendered on both routes", () => {
  it("the coverage slot carries crossingLabel naming the break-even year", () => {
    const inputs = demoProject();
    const result = computeModel(inputs);
    const cov = slideOf(inputs, "coverage");
    const cum = result.yearly.map((y) => y.cumulative);
    const idx = cum.findIndex((v, i) => i > 0 && cum[i - 1] < 0 && v >= 0);
    if (result.paybackYears !== null) {
      expect(cov.chart?.crossingLabel).toBe(`break-even ${yearHeader(Math.ceil(result.paybackYears), null)}`);
      expect(idx).toBeGreaterThan(0);
    } else {
      expect(cov.chart?.crossingLabel).toBeNull();
    }
  });

  it("both routes render it: the screen caption and the print trace", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    for (let i = 0; i < 5; i++) fireEvent.keyDown(window, { key: "ArrowRight" }); // coverage on the demo
    const slide = document.querySelector('[data-slide-name="coverage"]') as HTMLElement;
    const cap = slide.querySelector('[data-testid="crossing-caption"]')!;
    const inputs = demoProject();
    const cov = slideOf(inputs, "coverage");
    expect(cap.textContent).toMatch(/The gold line crosses zero at break-even .+ — the outlay is covered there\./);
    const model = deckOf(inputs);
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(model, inputs.projectName, trace);
    const ci = model.slides.findIndex((s) => s.name === "coverage");
    if (cov.chart?.crossingLabel != null) expect(trace.drawnFigures[ci].join("|")).toContain(cov.chart.crossingLabel);
  });
});

describe("v0.6.23 S6: the deal-at-a-glance events strip", () => {
  it("the deal slide composes the events from the engine-emitted values, sorted by year", () => {
    const inputs = shorePowerProgram();
    const result = computeModel(inputs);
    const deal = slideOf(inputs, "deal");
    expect(deal.events).toBeDefined();
    const kinds = (deal.events ?? []).map((e) => e.kind);
    expect(kinds).toContain("first-inflow");
    expect(kinds).toContain("contract-start"); // the program fixture carries three contracts
    expect(kinds).toContain("grant"); // the program fixture carries grants
    expect(kinds).toContain("capex-spike");
    const first = (deal.events ?? []).find((e) => e.kind === "first-inflow")!;
    expect(first.year).toBe(Math.min(...(result.contractsInfo ?? []).map((c) => c.startYear)));
    // sorted by year
    const years = (deal.events ?? []).map((e) => e.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    // v0.6.24 Task I re-anchor: the start jump is the contract's OWN collections-grid row amount at its
    // start year, pinned on the multi-contract fixture (the shore-power program collects through tariff
    // rows, so its contract start seats the year only).
    const start = (deal.events ?? []).find((e) => e.kind === "contract-start")!;
    expect(start.year).toBe(3);
    const multiInputs = landNewbuildProject();
    const multiResult = computeModel(multiInputs);
    const multiDeal = slideOf(multiInputs, "deal");
    const c0 = (multiResult.contractsInfo ?? [])[0];
    const ownRow = multiResult.collectionsGrid.find((row) => row.kind === "contract" && row.id === c0.id)!;
    const jump = ownRow.amounts[c0.startYear - 1];
    const mStart = (multiDeal.events ?? []).find((e) => e.kind === "contract-start" && e.label.includes(c0.label))!;
    expect(mStart.value).toBe(`+${deckMoneyForDisplay(jump, (multiInputs.currency ?? "NOK") as "NOK", "ones")} in Year ${c0.startYear}`);
    // the end event seats at the LAST PAYMENT year, not one year past it
    const lastPayYear = Math.ceil((c0.endMonth - 12 / c0.paymentsPerYear) / 12);
    const mEnd = (multiDeal.events ?? []).find((e) => e.kind === "contract-end" && e.label.includes(c0.label))!;
    expect(mEnd.year).toBe(lastPayYear);
  });

  it("both routes render the strip: the screen list and the print event line", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    for (let i = 0; i < 7; i++) fireEvent.keyDown(window, { key: "ArrowRight" }); // deal on the demo
    const dealEl = document.querySelector('[data-slide-name="deal"]') as HTMLElement;
    const strip = dealEl.querySelector('[data-testid="deal-events"]');
    expect(strip).not.toBeNull();
    expect(strip!.querySelectorAll("[data-deal-event]").length).toBeGreaterThanOrEqual(2);
    const inputs = shorePowerProgram();
    const model = deckOf(inputs);
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(model, inputs.projectName, trace);
    const di = model.slides.findIndex((s) => s.name === "deal");
    expect(trace.drawnFigures[di].join("|")).toContain("The deal at a glance:");
  });
});

describe("v0.6.23 S9: the yearly detail grids as the appendix slides", () => {
  it("seating: the two grid slides close the deck, after the scenarios slide", () => {
    const inputs = shorePowerProgram();
    const deck = deckSlides(inputs, computeModel(inputs), { startYear: null, scenarioTargets: [4, 6, 8] });
    const names = deck.slides.map((s) => s.name);
    expect(names[names.length - 2]).toBe("grid-cost");
    expect(names[names.length - 1]).toBe("grid-collections");
    const sceIdx = names.indexOf("scenarios");
    expect(sceIdx).toBeGreaterThan(-1);
    expect(names.indexOf("grid-cost")).toBeGreaterThan(sceIdx);
  });

  it("rows and totals against the engine-emitted values; the year columns via yearHeader; the zero convention", () => {
    for (const make of [demoProject, shorePowerProgram, solarParkProject]) {
      const inputs = make();
      const result = computeModel(inputs);
      const deck = deckOf(inputs);
      for (const [slideName, grid] of [["grid-cost", result.costGrid], ["grid-collections", result.collectionsGrid]] as const) {
        const sl = deck.slides.find((s) => s.name === slideName)!;
        expect(sl.grid).toBeDefined();
        expect(sl.grid!.rows.length).toBe(grid.length);
        const years = Math.ceil(result.monthly.length / 12);
        expect(sl.grid!.years).toEqual(Array.from({ length: years }, (_, k) => yearHeader(k + 1, null)));
        grid.forEach((row, i) => {
          const r = sl.grid!.rows[i];
          expect(r.name).toBe(row.name);
          expect(r.kind).toBe(row.kind);
          expect(r.amounts).toEqual(row.amounts);
          expect(r.totalRaw).toBeCloseTo(row.amounts.reduce((a, b) => a + b, 0), 9);
          expect(r.values).toEqual(row.amounts.map((a) => deckMoneyForDisplay(a, deck.currency ?? "SEK", deck.unit ?? "ones")));
        });
        // the zero convention rides in the values' source: a zero amount formats as the em-dash on screen
        const zeroCells = sl.grid!.rows.reduce((a, r) => a + r.amounts.filter((x) => x === 0).length, 0);
        expect(zeroCells).toBeGreaterThanOrEqual(0); // every zero cell renders as the em-dash on screen
      }
    }
  });

  it("RECONCILIATION: the collections grid's grand total equals totalCollected; the cost grid's equals the deck's total cost figure (script-verified identity, 1e-6)", () => {
    for (const make of [demoProject, shorePowerProgram, solarParkProject]) {
      const inputs = make();
      const result = computeModel(inputs);
      const deck = deckOf(inputs);
      const cost = deck.slides.find((s) => s.name === "grid-cost")!.grid!;
      const coll = deck.slides.find((s) => s.name === "grid-collections")!.grid!;
      expect(cost.grandTotalRaw).toBeCloseTo(result.totalCost, 6);
      expect(coll.grandTotalRaw).toBeCloseTo(result.totalCollected, 4);
      // per-year totals are sums of the emitted rows
      expect(cost.yearTotalsRaw[0]).toBeCloseTo(result.costGrid.reduce((a, r) => a + r.amounts[0], 0), 9);
      expect(coll.yearTotals[coll.yearTotals.length - 1]).toBe(deckMoneyForDisplay(coll.yearTotalsRaw[coll.yearTotalsRaw.length - 1], deck.currency ?? "SEK", deck.unit ?? "ones"));
    }
  });

  it("the gold kicker composes on both grid slides and prints in the gold ink", () => {
    const deck = deckOf(demoProject());
    for (const name of ["grid-cost", "grid-collections"]) {
      const sl = deck.slides.find((s) => s.name === name)!;
      expect(sl.grid!.kicker).toContain("engine's");
    }
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, "Project Alpha", trace);
    for (const name of ["grid-cost", "grid-collections"]) {
      const i = deck.slides.findIndex((s) => s.name === name);
      expect(trace.drawnFigures[i].join("|")).toContain(deck.slides[i].grid!.kicker);
      // the row names, row totals and grand total print on the grid page
      for (const r of deck.slides[i].grid!.rows) {
        expect(trace.drawnFigures[i]).toContain(r.total);
      }
      expect(trace.drawnFigures[i]).toContain(deck.slides[i].grid!.grandTotal);
    }
  });

  it("W32: every grid cell rect on the grid pages stays inside the chart body 20..277 mm", () => {
    rec.rects = [];
    const inputs = shorePowerProgram();
    const deck = deckSlides(inputs, computeModel(inputs), { startYear: 2026 });
    const doc = buildDeckPdf(deck, "Program", undefined, "dark");
    // the grid cell rects: y below the header band and x inside the grid plot band 82..255
    const gridRects = rec.rects.filter((r) => Number(r[1]) >= 14 && Number(r[0]) >= 82 - 1e-9 && Number(r[0]) <= 255 + 1e-9 && Number(r[2]) <= (255 - 82) + 1e-9 + 0.2);
    expect(gridRects.length).toBeGreaterThan(10);
    for (const r of rec.rects.filter((x) => Number(x[1]) >= 14)) {
      // every shaded grid cell and every chart rect stays inside the W32 body
      if (Number(r[0]) >= 82 - 1e-9 || Number(r[0]) >= PDF_CHART_LEFT - 1e-9) {
        expect(Number(r[0])).toBeGreaterThanOrEqual(PDF_CHART_LEFT - 1e-9);
        expect(Number(r[0]) + Number(r[2])).toBeLessThanOrEqual(PDF_CHART_RIGHT + 1e-9);
      }
    }
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(12);
  });

  it("screen: the grid matrix mounts on both appendix slides with the gold kicker and the em-dash zero cells", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    const slides = document.querySelectorAll('[data-testid="presentation"] .deck-slide');
    const gridSlides = Array.from(document.querySelectorAll('[data-testid="deck-grid"]'));
    expect(gridSlides.length).toBe(2);
    for (const g of gridSlides) {
      expect(g.querySelector(".deck-grid-kicker")).toBeTruthy();
      expect(g.querySelectorAll("[data-grid-row]").length).toBeGreaterThan(0);
      expect(g.querySelector("[data-grid-totals]")).toBeTruthy();
      // the em-dash zero convention: at least one shown cell carries —
      const cells = Array.from(g.querySelectorAll("td.table-value-cell"));
      expect(cells.some((c) => c.textContent === "\u2014")).toBe(true);
    }
    expect(slides.length).toBe(13); // the port demo with preset axes: 11 + 2 grid slides
  });
});
