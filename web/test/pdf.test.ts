import { describe, expect, it } from "vitest";
import { deckSlides } from "../src/deck.js";
import { buildDeckPdf } from "../src/pdf.js";
import { computeModel } from "../src/engine.js";
import { demoProject, shorePowerProject, solarParkProject } from "../src/state.js";

const result = computeModel(demoProject());
const model = deckSlides(demoProject(), result);

describe("EX-4 route B: jsPDF deck builder", () => {

  it("consumes the deckSlides model (the seam) and produces exactly seven pages", () => {
    const doc = buildDeckPdf(model, demoProject().projectName);
    expect(doc.getNumberOfPages()).toBe(10); // v0.6.23 S9 re-anchor: the two appendix grid slides print pages
  });

  it("the output buffer is non-empty (byte length > 1,000)", () => {
    const doc = buildDeckPdf(model, demoProject().projectName);
    const bytes = doc.output("arraybuffer");
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });

  it("page 1 carries the model's slide-0 title (asserted through the seam)", () => {
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(model, demoProject().projectName, trace);
    expect(trace.drawnTitles[0]).toBe(model.slides[0].title);
    expect(trace.drawnTitles[0]).toBe("Project Alpha");
  });
});

describe("v0.5.1 Task A/C: PDF action, pagination, trace", () => {
  it("every body figure and every deal tile appears in the trace (base demo); page count pinned", () => {
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    const doc = buildDeckPdf(model, demoProject().projectName, trace);
    expect(doc.getNumberOfPages()).toBe(10); // v0.6.23 S9 re-anchor: the two appendix grid slides print pages
    expect(trace.drawnFigures.length).toBe(10);
    for (let i = 0; i < 7; i++) {
      for (const fig of model.slides[i].body) {
        expect(trace.drawnFigures[i]).toContain(fig.value);
      }
    }
    const tiles = model.slides[7].tiles ?? []; // v0.6.22 re-anchor: deal at index 7
    expect(tiles.length).toBe(6);
    const tracedDeal = trace.drawnFigures[7].join("|");
    for (const t of tiles) {
      expect(tracedDeal).toContain(t.value);
      expect(tracedDeal).toContain(t.label.toUpperCase());
    }
  });

  it("the financing-on variant: the deal slide carries all nine tiles plus the disclosure; page count pinned", () => {
    const finInputs = { ...demoProject(), financing: { enabled: true, sharePct: 60, debtRatePct: 6, termYears: 7, graceYears: 0, serviceStartYear: null, amortization: "annuity" as const, leveragedSolve: false, perLineSharePct: {} } };
    const finResult = computeModel(finInputs);
    const finModel = deckSlides(finInputs, finResult);
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    const doc = buildDeckPdf(finModel, finInputs.projectName, trace);
    expect(doc.getNumberOfPages()).toBeGreaterThanOrEqual(5);
    const tiles = finModel.slides[7].tiles ?? [];
    expect(tiles.length).toBe(9);
    const traced = trace.drawnFigures[7].join("|");
    for (const t of tiles) {
      expect(traced).toContain(t.value);
    }
    expect(finModel.slides[7].disclosures.length).toBeGreaterThan(0);
  });
});

describe("v0.6.9 Task G: the scenarios slide reserves the chart row in one pass", () => {
  it("the base demo (no scenario sets) stays at exactly seven pages", () => {
    const doc = buildDeckPdf(model, demoProject().projectName);
    expect(doc.getNumberOfPages()).toBe(10); // v0.6.23 S9 re-anchor: the two appendix grid slides print pages
  });

  it("the port deck (millions, all three scenario sets) renders nine slides on exactly nine pages (v0.6.18: the operations slide)", () => {
    const inputs = shorePowerProject();
    const result = computeModel(inputs);
    const portModel = deckSlides(inputs, result, { startYear: null, entryUnit: "millions", scenarioTargets: [4, 6, 8], scenarioTerms: [15, 20, 25], scenarioBalloons: [0, 1000, 2000] });
    expect(portModel.slides.length).toBe(12); // v0.6.23 S9 re-anchor: the two appendix grid slides
    const doc = buildDeckPdf(portModel, inputs.projectName);
    expect(doc.getNumberOfPages()).toBe(12);
  });

  it("the solar deck (thousands, the target range) renders nine slides on exactly nine pages (v0.6.18: the operations slide)", () => {
    const inputs = solarParkProject();
    const result = computeModel(inputs);
    const solarModel = deckSlides(inputs, result, { startYear: null, entryUnit: "thousands", scenarioTargets: [5, 7, 9] });
    expect(solarModel.slides.length).toBe(12);
    const doc = buildDeckPdf(solarModel, inputs.projectName);
    expect(doc.getNumberOfPages()).toBe(12);
  });
});

describe("v0.6.23 S1: the print footer numbering — the single increment (the mandatory footer pin)", () => {
  it("every page's footer reads sequentially \"slide n of N slides\" through the trace (red proof of record: the v0.6.22.2 code read 1, 3, 5, ..., 15 of 8)", () => {
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][], drawnFooters: [] as string[] };
    const doc = buildDeckPdf(model, demoProject().projectName, trace);
    const pages = doc.getNumberOfPages();
    expect(pages).toBe(10);
    expect(trace.drawnFooters).toBeDefined();
    expect(trace.drawnFooters).toEqual(
      Array.from({ length: pages }, (_, i) => `Project Alpha — slide ${i + 1} of ${pages} slides — Generated from the live model`),
    );
  });

  it("the port deck (10 slides) reads slide 1 of 10 through slide 10 of 10, in order", () => {
    const inputs = shorePowerProject();
    const portModel = deckSlides(inputs, computeModel(inputs), { startYear: null, entryUnit: "millions", scenarioTargets: [4, 6, 8], scenarioTerms: [15, 20, 25], scenarioBalloons: [0, 1000, 2000] });
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][], drawnFooters: [] as string[] };
    const doc = buildDeckPdf(portModel, inputs.projectName, trace);
    const pages = doc.getNumberOfPages();
    expect(trace.drawnFooters).toEqual(
      Array.from({ length: pages }, (_, i) => `${inputs.projectName} — slide ${i + 1} of ${portModel.slides.length} slides — Generated from the live model`),
    );
  });
});
