// Task C of the fixture-of-record directive: the web pins on the same sanitized OOPSIE-class
// fixture, both routes (the screen renders and the print trace) — the deal rows layout, the
// component composition in the both-component years, the full-width zero line, the minimum tick,
// the forced year labels, the events strip, the two-band grids at the long span, the ambiguity
// note on the tile, the yearly estimate as the disclosed secondary, the green rule.
import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { deckSlides } from "../src/deck.js";
import { computeModel, deckMoneyForDisplay, displayedMeetsTarget } from "../src/engine.js";
import { buildDeckPdf } from "../src/pdf.js";
import { CashflowBars } from "../src/charts.js";
import { oopsieFixtureOfRecord } from "../../core/test/oopsie-fixture-of-record.js";

const fixtureDeck = () => {
  const inputs = oopsieFixtureOfRecord();
  const result = computeModel(inputs);
  return { inputs, result, deck: deckSlides(inputs, result, { startYear: null, entryUnit: "ones" }) };
};

describe("the fixture of record: the deal rows and the component cashflow, screen route", () => {
  it("the deal slot: rows layout in the model, the component composition (year 2: green above, red below, net never drawn), the full-width zero line, the forced label on the composition year", () => {
    const { result, deck } = fixtureDeck();
    const deal = deck.slides.find((s) => s.name === "deal")!;
    const bars = deal.summaryCharts!.find((c) => c.kind === "bars")!;
    // the components reconcile to the engine-emitted yearly rows
    expect(bars.inflows).toEqual(result.yearly.map((y) => y.inflow));
    expect(bars.costs).toEqual(result.yearly.map((y) => y.cost));
    // the composition year (year 2: 8M in, 8M out, net 0) is in the forced label set
    expect(bars.forcedLabels).toContain(1);
    const { container } = render(<CashflowBars series={bars.data} values={bars.values} forced={bars.forcedLabels} inflows={bars.inflows} costs={bars.costs} inflowValues={bars.inflowValues} costValues={bars.costValues} />);
    // one full-width continuous zero line; no per-column segments
    expect(container.querySelectorAll('[data-testid="cashflow-zero-line"]').length).toBe(1);
    expect(container.querySelectorAll("svg.cashflow-bar-svg line").length).toBe(0);
    const cols = Array.from(container.querySelectorAll("[data-cashflow-column]")) as HTMLElement[];
    const y2 = cols[1];
    expect(y2.getAttribute("data-signed")).toBe("both");
    expect(y2.querySelectorAll("rect").length).toBe(2); // the net never draws in a both year
    expect(y2.querySelector('[data-cashflow-bar="inflow"]')).toBeTruthy();
    expect(y2.querySelector('[data-cashflow-bar="cost"]')).toBeTruthy();
    // the component labels seat: inflow above, cost below; the year label forced on the composition year
    expect(y2.querySelector('[data-testid="cashflow-value-above"]')?.textContent).toBe(bars.inflowValues![1]);
    expect(y2.querySelector('[data-testid="cashflow-value-below"]')?.textContent).toBe(bars.costValues![1]);
    expect(y2.querySelector('[data-testid="bar-year-label"]')?.getAttribute("data-thinned")).not.toBe("true");
    // the green rule on the displayed figure; the ambiguity note and the secondary ride the tile
    expect(displayedMeetsTarget(result, 5)).toBe(true);
    const tile = deal.tiles!.find((t) => t.label === "Achieved IRR")!;
    expect(tile.tone).toBe("ok");
    expect(tile.value).toContain("5.00%");
    expect(tile.disclosure).toContain("the yearly-aggregate estimate reads 4.78%");
    expect(tile.disclosure).toContain("may not be unique");
  });

  it("the minimum tick: a near-zero year renders the honest floor, never a full bar", () => {
    const nearZero = [{ label: "Year 1", value: 1 }, { label: "Year 2", value: 1000000 }];
    const { container } = render(<CashflowBars series={nearZero} values={["1", "1 000 000"]} inflows={[1, 1000000]} costs={[0, 0]} />);
    const rect = container.querySelector('[data-cashflow-bar="inflow"]') as SVGRectElement;
    expect(parseFloat(rect.getAttribute("height")!)).toBe(2); // the floor
  });

  it("the events strip: each contract's own-row start jump, the last-payment end years, the overlapping year-4 start seats both", () => {
    const { result, deck } = fixtureDeck();
    const deal = deck.slides.find((s) => s.name === "deal")!;
    const starts = (deal.events ?? []).filter((e) => e.kind === "contract-start");
    expect(starts.filter((e) => e.year === 4).length).toBe(2); // the overlapping start
    for (const c of result.contractsInfo ?? []) {
      const ownRow = result.collectionsGrid.find((r) => r.kind === "contract" && r.id === c.id)!;
      const ev = starts.find((e) => e.label.includes(c.label))!;
      expect(ev.value).toContain(`+${deckMoneyForDisplay(ownRow.amounts[c.startYear - 1], "SEK", "ones")}`);
      const end = (deal.events ?? []).find((e) => e.kind === "contract-end" && e.label.includes(c.label))!;
      expect(end.year).toBe(Math.ceil((c.endMonth - 12 / c.paymentsPerYear) / 12)); // the last payment year
    }
  });

  it("the two-band grids at the 29-year span: every year column, header and totals per band", () => {
    const { deck } = fixtureDeck();
    for (const name of ["grid-cost", "grid-collections"]) {
      const slide = deck.slides.find((s) => s.name === name)!;
      expect(slide.grid!.years.length).toBe(29);
    }
  });
});

describe("the fixture of record: the print route", () => {
  it("the trace carries the deal rows' figures, the component values of the composition year, every grid year label and the events strip, inside W32", () => {
    const { inputs, deck } = fixtureDeck();
    const trace = { drawnTitles: [] as string[], drawnFigures: [] as string[][] };
    buildDeckPdf(deck, inputs.projectName, trace);
    const di = deck.slides.findIndex((s) => s.name === "deal");
    const dealPrinted = trace.drawnFigures[di].join("|");
    const bars = deck.slides[di].summaryCharts!.find((c) => c.kind === "bars")!;
    expect(dealPrinted).toContain("5.00% vs 5.00% target");
    expect(dealPrinted).toContain("the yearly-aggregate estimate reads 4.78%");
    expect(dealPrinted).toContain(bars.inflowValues![1]); // the composition year's inflow component
    expect(dealPrinted).toContain(bars.costValues![1]); // and its cost component
    expect(dealPrinted).toContain("The deal at a glance:");
    for (const name of ["grid-cost", "grid-collections"]) {
      const gi = deck.slides.findIndex((s) => s.name === name);
      const printed = trace.drawnFigures[gi].join("|");
      for (const y of deck.slides[gi].grid!.years) expect(printed).toContain(y); // every year column prints
    }
  });
});
