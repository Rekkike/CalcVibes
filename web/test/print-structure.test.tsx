import { describe, expect, it } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { App } from "../src/App.js";
import * as fs from "fs";

const byAction = (v: string) => document.querySelector('[data-action="' + v + '"]') as HTMLElement;

describe("Task B: full-deck print rendering", () => {
  it("all eleven slide sections are mounted in the presentation DOM with active flags (v0.6.7 re-anchor: the port loader presets the scenario axes, so the deck carries eight slides; v0.6.13.1 re-anchor: the demo carries an authored timeline, so the Gantt slide mounts as the ninth; v0.6.18 re-anchor: the demo carries operating lines, so the conditional operations slide mounts, a tenth; v0.6.22 re-anchor: the flow slide composes after recovery, an eleventh)", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    const slides = document.querySelectorAll('[data-testid="presentation"] .deck-slide');
    expect(slides.length).toBe(13); // v0.6.23 S9 re-anchor
    const names = Array.from(slides).map((s) => (s as HTMLElement).getAttribute("data-slide-name"));
    expect(names).toEqual(["title", "summary", "investment", "timeline", "operations", "recovery", "flow", "coverage", "returns", "deal", "scenarios", "grid-cost", "grid-collections"]); // v0.6.23 S9 re-anchor: the appendix grid slides
    const active = Array.from(slides).map((s) => (s as HTMLElement).getAttribute("data-slide-active"));
    expect(active).toEqual(Array.from({ length: 13 }, (_, i) => (i === 0 ? "true" : "false"))); // v0.6.23 S9 re-anchor: thirteen slides
    // navigation chrome per slide: header and footer
    for (const s of slides) {
      expect((s as HTMLElement).querySelector(".deck-slide-header")).toBeTruthy();
      expect((s as HTMLElement).querySelector(".deck-slide-footer")).toBeTruthy();
    }
  });

  it("the print rules target all slides: page-break on the print class, inactive slides shown in print", async () => {
    const css = fs.readFileSync("src/index.css", "utf8");
    expect(css).toContain(".deck-slide-print { page-break-after: always; }");
    expect(css).toContain('.deck-slide[data-slide-active="false"] { display: block; }');
    expect(css).toContain("button { display: none; }");
  });
});

describe("Task E: composition, one figure (re-anchored to the composition rows per v0.5.6)", () => {
  it("the deck investment slide carries exactly one composition figure: the labeled rows", () => {
    render(<App />);
    fireEvent.click(byAction("load-demo"));
    fireEvent.click(byAction("present"));
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(document.querySelector('[data-slide-name="investment"] [data-testid="composition-donut"]')).toBeNull();
    expect(document.querySelectorAll('[data-slide-name="summary"] [data-testid="composition-donut"]').length).toBe(2);
    // v0.6.15 re-anchor: the ledger waterfall replaces the composition rows (six capital lines).
    const rows = document.querySelector('[data-slide-name="investment"] [data-testid="ledger-waterfall"]');
    expect(rows).toBeTruthy();
    expect((rows as HTMLElement).querySelectorAll('[data-ledger-row][data-ledger-kind="capital"]').length).toBe(6);
  });
});
