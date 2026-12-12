// Task B of the fixture-of-record directive: the core pins on the solved OOPSIE-class fixture of
// record — goalBasis "solve", goalMet true, the headline at the target (the solve identity rate),
// the yearly-aggregate secondary strictly below the target, headlineSource "yearly", the
// ambiguity note present, npvAtTarget at the identity — and the fixture's own golden literals at
// full precision, so every future pass no-drifts against them.
import { describe, expect, it } from "vitest";
import { computeModel, countSignChanges } from "../src/engine.js";
import { oopsieFixtureOfRecord } from "./oopsie-fixture-of-record.js";

describe("the OOPSIE-class fixture of record: the class shape", () => {
  it("carries every class property: funding interleaved with construction capex, overlapping contract starts, post-construction collections, a 29-year horizon, the yearly-headline class, the composition year", () => {
    const inputs = oopsieFixtureOfRecord();
    const r = computeModel(inputs);
    // the yearly-headline class: monthly sign changes above one, the yearly aggregate at one
    expect(r.signChanges).toBeGreaterThan(1);
    expect(countSignChanges(r.yearly.map((y) => y.net))).toBeLessThanOrEqual(1);
    expect(r.headlineSource).toBe("yearly");
    // the two-band grid class: the horizon is past 24 years
    expect(r.yearly.length).toBe(29);
    // the composition class: year 2 carries both components material with a near-zero net
    const y2 = r.yearly[1];
    expect(y2.inflow).toBeGreaterThan(0);
    expect(y2.cost).toBeGreaterThan(0);
    expect(Math.abs(y2.net)).toBeLessThan(0.25 * Math.max(y2.inflow, y2.cost));
    // overlapping contract start years (k1 and k2 both start in year 4), staggered terms
    const starts = (r.contractsInfo ?? []).map((c) => c.startYear);
    expect(starts.filter((s) => s === 4).length).toBe(2);
  });
});

describe("the OOPSIE-class fixture of record: the solved pins", () => {
  it("goalBasis solve, goalMet true, the headline the target, the secondary strictly below it, the identity holds, the note present", () => {
    const r = computeModel(oopsieFixtureOfRecord());
    expect(r.goalBasis).toBe("solve");
    expect(r.goalMet).toBe(true);
    expect(r.achievedIrr).toBeCloseTo(0.05, 9); // the solve identity rate — the 5.00 class
    expect(r.achievedYearlyIrr).not.toBeNull();
    expect((r.achievedYearlyIrr as number)).toBeLessThan(0.05); // the disclosed secondary, strictly below the target
    expect(r.achievedYearlyIrr).toBeCloseTo(0.04784015676529518, 12);
    expect(Math.abs(r.npvAtTarget)).toBeLessThan(1e-6); // the identity
    expect(r.irrAmbiguityNote).not.toBeNull();
  });

  it("the golden literals of the fixture at full precision (no-drift against every future pass)", () => {
    const r = computeModel(oopsieFixtureOfRecord());
    expect(r.totalCost).toBe(60000000);
    expect(r.paymentAmount).toBeCloseTo(229264.46644810398, 8);
    expect(r.totalCollected).toBeCloseTo(98379339.9344313, 6);
    expect(r.achievedIrr).toBeCloseTo(0.05000000000000071, 15);
    expect(r.achievedYearlyIrr).toBeCloseTo(0.04784015676529518, 15);
    expect(r.netGain).toBeCloseTo(38379339.9344313, 6);
  });
});
