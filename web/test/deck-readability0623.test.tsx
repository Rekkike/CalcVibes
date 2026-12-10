import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import { deckSlides } from "../src/deck.js";
import { computeModel, deckMoneyForDisplay } from "../src/engine.js";
import { buildDeckPdf } from "../src/pdf.js";
import { DECISION_DISCLOSURE, demoProject, shorePowerProgram, yearHeader } from "../src/state.js";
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
    let shown = 0;
    valueLabels.forEach((el, k) => {
      if (k % step === 0) { expect(el.textContent).not.toBe("\u00a0"); shown++; }
      else expect(el.getAttribute("data-thinned")).toBe("true");
    });
    expect(shown).toBe(Math.ceil(n / step));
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
    // a contract start carries its jump size
    const start = (deal.events ?? []).find((e) => e.kind === "contract-start")!;
    expect(start.value).toContain(" in ");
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
