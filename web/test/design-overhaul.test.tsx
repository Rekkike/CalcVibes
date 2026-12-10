import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import * as fs from "fs";

const byAction = (v: string) => document.querySelector('[data-action="' + v + '"]') as HTMLElement;
const byNav = (v: string) => document.querySelector('[data-nav="' + v + '"]') as HTMLElement;

describe("Task B: TOKEN-SET / surfaces / typography (structural)", () => {
  it("TOKEN-SET: every named token present with its exact value", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/--bg:\s*#f7f7fa/);
    expect(css).toMatch(/--card:\s*#ffffff/);
    expect(css).toMatch(/--tint:\s*#f2f2f5/);
    expect(css).toMatch(/--line:\s*#e5e5ea/);
    expect(css).toMatch(/--ink:\s*#343434/);
    expect(css).toMatch(/--mut:\s*#717273/);
    expect(css).toMatch(/--navy:\s*#103558/);
    expect(css).toMatch(/--accent:\s*#0074ba/);
    expect(css).toMatch(/--accent-tint:\s*#cce9ff/);
    expect(css).toMatch(/--ok:\s*#059669/);
    expect(css).toMatch(/--bad:\s*#e11d48/);
    expect(css).toMatch(/--warn:\s*#b45309/);
  });

  it("CARD-SURFACE / BADGE-PILL / BUTTON-PRIMARY / TOPBAR-BLUR / TYPO-SCALE", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.app-root section\s*\{[^}]*border-radius:\s*14px/);
    expect(css).toMatch(/\.app-root section\s*\{[^}]*box-shadow:\s*0 1px 2px rgba\(16, 53, 88, 0\.05\)/);
    expect(css).toMatch(/\.app-root \.badge\s*\{[^}]*border-radius:\s*999px/);
    expect(css).toMatch(/\.app-root button\.btn-primary\s*\{[^}]*background:\s*var\(--accent\)/);
    expect(css).toMatch(/\.app-root header\.app-header\s*\{[^}]*backdrop-filter:\s*blur\(6px\)/);
    expect(css).toMatch(/\.app-root h2\s*\{[^}]*font-size:\s*17px/);
    expect(css).toMatch(/\.stat-value|font-size:\s*21px/);
    expect(css).toMatch(/letter-spacing:\s*0\.08em/);
    expect(css).toMatch(/\.app-root \.lead\s*\{[^}]*font-size:\s*13px/);
    expect(css).toMatch(/font-size:\s*11px/);
  });

  it("GRID-STICKY: the sticky name-column and horizontal-scroll rules exist", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.app-root \.yearly-grid \.sticky-col\s*\{[^}]*position:\s*sticky/);
    expect(css).toMatch(/\.app-root \.yearly-grid \.grid-scroll\s*\{[^}]*overflow-x:\s*auto/);
  });

  it("LENGTH-HINT: the derived value renders", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    const hint = document.querySelector('[data-testid="length-hint"]');
    // v0.6.7 re-anchor: the port fixture derives a 276-month (23-year) horizon.
    expect(hint && hint.textContent).toContain("276 months (23 years)");
  });

  it("COLL-LABELS: the collections editor rows carry calendar-year labels via the shared helper", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.change(document.querySelector('[data-field="startYear"]') as HTMLElement, { target: { value: "2026" } });
    fireEvent.click(byNav("repayment"));
    const editor = document.querySelector('[data-testid="collections-editor"]') as HTMLElement;
    editor.querySelector("details")?.setAttribute("open", "true");
    fireEvent.click(editor.querySelector('[data-action="add-col-override"]') as HTMLElement);
    const row = document.querySelector('[data-override-year]') as HTMLElement;
    expect(row.getAttribute("data-calendar-label")).toBe("2028");
  });

  it("COLL-LABELS-VISIBLE: each collections row shows the yearHeader label beside the model-year input, matching the row attribute (v0.6.12 Task B)", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.change(document.querySelector('[data-field="startYear"]') as HTMLElement, { target: { value: "2026" } });
    fireEvent.click(byNav("repayment"));
    const editor = document.querySelector('[data-testid="collections-editor"]') as HTMLElement;
    fireEvent.click(editor.querySelector('[data-action="add-col-override"]') as HTMLElement);
    const row = document.querySelector('[data-override-year]') as HTMLElement;
    const label = row.querySelector('td [data-testid="col-override-calendar-label"]') as HTMLElement;
    expect(label).not.toBeNull();
    expect(label.classList.contains("muted")).toBe(true);
    expect(label.parentElement?.querySelector('[data-field="col-override-year"]')).not.toBeNull();
    expect(label.textContent).toBe("2028");
    expect(label.textContent).toBe(row.getAttribute("data-calendar-label"));

    fireEvent.click(byNav("overview"));
    fireEvent.change(document.querySelector('[data-field="startYear"]') as HTMLElement, { target: { value: "" } });
    fireEvent.click(byNav("repayment"));
    const unsetRow = document.querySelector('[data-override-year]') as HTMLElement;
    const unsetLabel = unsetRow.querySelector('[data-testid="col-override-calendar-label"]') as HTMLElement;
    expect(unsetLabel.textContent).toBe("Year 3");
    expect(unsetLabel.textContent).toBe(unsetRow.getAttribute("data-calendar-label"));
  });
});

describe("Task C: STAGE-BG / GLOWS / FADE / DISPLAY-TYPE / CHROME (structural)", () => {
  it("STAGE-BG: the stage token exact", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/--stage:\s*#081c33/);
  });

  it("GLOWS: both radial gradients at the pinned positions and alphas", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/radial-gradient\(ellipse 80% 60% at 70% -10%, rgba\(0, 116, 186, 0\.20\)/);
    expect(css).toMatch(/radial-gradient\(ellipse 60% 50% at 10% 110%, rgba\(204, 233, 255, 0\.06\)/);
  });

  it("FADE and DISPLAY-TYPE and CHROME", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/animation:\s*deckfade 0\.35s ease-out/);
    expect(css).toMatch(/@keyframes deckfade/);
    expect(css).toMatch(/translateY\(16px\)/);
    expect(css).toMatch(/\[data-testid="presentation"\] h1\s*\{[^}]*font-size:\s*52px/);
    expect(css).toMatch(/letter-spacing:\s*-0\.02em/);
    expect(css).toMatch(/\[data-testid="presentation"\] h2\s*\{[^}]*font-size:\s*30px/);
    expect(css).toMatch(/letter-spacing:\s*0\.3em/);
    expect(css).toMatch(/\.deck-slide-header\s*\{[^}]*letter-spacing:\s*0\.2em/);
    expect(css).toMatch(/\.dot\.active\s*\{[^}]*width:\s*24px/);
  });
});

describe("Task D: charts (structural, engine-traceable)", () => {
  it("CHART-APP (re-anchored per v0.6R): the signed cashflow chart renders costs below the baseline, inflows above, and the cumulative line overlaid on the same axis", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byNav("results"));
    const chart = document.querySelector('[data-testid="signed-cashflow"]') as HTMLElement;
    expect(chart).toBeTruthy();
    const costBars = chart.querySelectorAll('[data-chart-bar="cost"]');
    const inflowBars = chart.querySelectorAll('[data-chart-bar="inflow"]');
    // v0.6.7 re-anchor: the port fixture renders one bar pair per engine year (23 years).
    expect(costBars.length).toBe(23);
    expect(inflowBars.length).toBe(23);
    expect((costBars[0] as SVGPolygonElement).getAttribute("fill")).toBe("#fb7185");
    expect((inflowBars[0] as SVGPolygonElement).getAttribute("fill")).toBe("#34d399");
    const zeroY = chart.querySelector('[data-testid="zero-baseline"]')?.getAttribute("y1");
    expect(zeroY).not.toBeNull();
    const z = Number(zeroY);
    for (const bar of Array.from(costBars)) {
      const pts = (bar.getAttribute("points") as string).split(" ").map((xy) => Number(xy.split(",")[1]));
      expect(Math.min(...pts)).toBeCloseTo(z, 1);
      expect(Math.max(...pts)).toBeGreaterThan(z - 1);
      expect(bar.getAttribute("data-signed")).toBe("below");
    }
    for (const bar of Array.from(inflowBars)) {
      const pts = (bar.getAttribute("points") as string).split(" ").map((xy) => Number(xy.split(",")[1]));
      expect(Math.max(...pts)).toBeCloseTo(z, 1);
      expect(Math.min(...pts)).toBeLessThan(z + 1);
      expect(bar.getAttribute("data-signed")).toBe("above");
    }
    const line = chart.querySelector('[data-chart-line="cumulative"]');
    expect(line).toBeTruthy();
    expect(line?.getAttribute("stroke")).toBe("#0074ba");
    expect(chart.querySelector("svg text")).toBeNull();
    expect(document.querySelector('[data-testid="cost-inflow-columns"]')).toBeNull();
    expect(document.querySelector('[data-testid="cumulative-line"]')).toBeNull();
  });

  it("APP-ROWS and DONUT-WORKING (re-anchored per v0.6R): the Cost section renders the composition rows beside the working donut (labels outside the geometry, the whole circle)", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byNav("costs"));
    const rows = document.querySelector('[data-testid="composition-rows-wrap"] [data-testid="composition-rows"]') as HTMLElement;
    // v0.6.10 re-anchor: the program fixture carries six cost lines.
    expect(rows.querySelectorAll("[data-composition-row]").length).toBe(6);
    const donut = document.querySelector('[data-testid="composition-donut"]') as HTMLElement;
    expect(donut).toBeTruthy();
    const segments = donut.querySelectorAll("[data-donut-segment]");
    expect(segments.length).toBe(6);
    const colors = new Set(Array.from(segments).map((sg) => (sg as SVGPathElement).getAttribute("stroke")));
    expect(colors.size).toBe(6);
    expect(donut.querySelector("svg text")).toBeNull();
    expect(donut.querySelector('[data-testid="donut-center-total"]')).toBeTruthy();
    const labels = donut.querySelectorAll('[data-testid="donut-label"]');
    expect(labels.length).toBe(6);
    for (const label of Array.from(labels)) {
      expect(donut.querySelector("svg")?.contains(label)).toBe(false);
    }
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.app-root \.donut-svg\s*\{[^}]*max-width:\s*100%/);
  });

  it("CHART-DECK: the investment donut and recovery bars render on the stage", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    const investmentSlot = document.querySelector('[data-slide-chart="investment"]') as HTMLElement;
    const recoverySlot = document.querySelector('[data-slide-chart="recovery"]') as HTMLElement;
    expect(investmentSlot.querySelector('[data-testid="ledger-waterfall"]')).toBeTruthy(); // v0.6.15: the composition rows retired from the investment slide
    expect(recoverySlot.querySelector('[data-testid="recovery-bars"]')).toBeTruthy();
    const bars = recoverySlot.querySelectorAll('[data-recovery-column]');
    // v0.6.18 Task H1 re-anchor: the annual basis — one column per program year (23), never bucketed.
    expect(bars.length).toBe(23);
  });

  it("CHART-TRACE: the mapped values equal the engine fields (perturb the mapping and this fails)", async () => {
    const { demoProject } = await import("../src/state.js");
    const { computeModel } = await import("../src/engine.js");
    const { deckSlides } = await import("../src/deck.js");
    const result = computeModel(demoProject());
    const deck = deckSlides(demoProject(), result, { startYear: null });
    // v0.6.18 Task J.1: the investment slide's dead rows-chart field is retired; the ledger rows trace the engine
    const donutData = deck.slides[2].waterfall!.rows.filter((r) => r.kind === "capital");
    expect(donutData.length).toBe(result.lineTotals.length);
    for (let i = 0; i < donutData.length; i++) {
      expect(donutData[i].raw).toBe(result.lineTotals[i].total);
    }
    const barsData = deck.slides[3].chart?.data;
    expect(barsData?.length).toBe(result.yearly.length);
    for (let k = 0; k < (barsData?.length ?? 0); k++) {
      expect(barsData?.[k].value).toBe(result.yearly[k].inflow);
    }
  });

  it("PDF-CHART: the PDF pages carry the rect equivalents", async () => {
    const { demoProject } = await import("../src/state.js");
    const { computeModel } = await import("../src/engine.js");
    const { deckSlides } = await import("../src/deck.js");
    const { buildDeckPdf } = await import("../src/pdf.js");
    const result = computeModel(demoProject());
    const model = deckSlides(demoProject(), result, { startYear: null });
    expect(model.slides[2].chart).toBeUndefined(); // v0.6.18 Task J.1
    expect(model.slides[3].chart?.kind).toBe("bars");
    const doc = buildDeckPdf(model, "Project Alpha");
    expect(doc.getNumberOfPages()).toBe(10); // v0.6.23 S9 re-anchor: the two appendix grid slides print pages
    const bytes = doc.output("arraybuffer");
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });
});

describe("Task E: semantic states", () => {
  it("SEMANTIC-GOAL: tone classes render on the goal-met surfaces", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.app-root \.tone-ok\s*\{[^}]*var\(--ok\)/);
    expect(css).toMatch(/\.app-root \.tone-bad\s*\{[^}]*var\(--bad\)/);
  });

  it("SEMANTIC-WARN: the warning tint is distinct from the disclosure style", () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toMatch(/\.app-root \.warning\s*\{[^}]*var\(--bad\)/);
    expect(css).toMatch(/\.app-root \.warning\s*\{[^}]*color-mix\(in srgb, var\(--bad\) 8%/);
    expect(css).toMatch(/\.app-root \.muted\s*\{[^}]*var\(--mut\)/);
  });
});
