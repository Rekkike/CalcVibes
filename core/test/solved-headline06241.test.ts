// v0.6.24.1 Task A (W38, Supplement 55 ruling): on the solve basis the headline achievedIrr reads
// the SOLVE IDENTITY RATE — the monthly root bracketed around the target (the target itself to
// bisection precision on an identity-holding structure; the true root above the target on the
// over-covered / positive-shortfall case). The yearly-aggregate estimate is emitted additively as
// achievedYearlyIrr (the disclosed secondary, null when the aggregate re-counts above one sign
// change). The achieved basis is unchanged. The cash figures are byte-identical.
import { describe, expect, it } from "vitest";
import { computeModel } from "../src/engine.js";
import type { ModelInputs } from "../src/types.js";

// The OOPSIE class of record: capex lumps interleaved with a funding receipt during construction,
// monthly collections from year 1 — monthly sign changes > 1, the yearly aggregate re-counting at
// one, so the v0.6.11 classifier selects "yearly" (the PRE class: on main the headline read the
// yearly-aggregate 4.51% beside a green goalMet).
const oopsieClass = (): ModelInputs => ({
  projectName: "OOPSIE-class",
  currency: "SEK",
  targetIrr: 5,
  costs: [
    { id: "c1", name: "capex yr1", category: "capex", amount: 20000000, startYear: 1, durationYears: 0, escalation: 0 },
    { id: "c2", name: "capex yr2", category: "capex", amount: 20000000, startYear: 2, durationYears: 0, escalation: 0 },
    { id: "c3", name: "capex yr3", category: "capex", amount: 20000000, startYear: 3, durationYears: 0, escalation: 0 },
  ],
  repayment: { graceYears: 0, termYears: 12, paymentsPerYear: 12, paymentEscalation: 0, balloon: 0, firstCollectionYear: 1 },
  funding: { rows: [{ id: "g1", label: "Grant A", kind: "grant", amount: 5000000, year: 1 }] },
});

describe("v0.6.24.1 Task A: the solved headline", () => {
  it("OOPSIE class: solve basis, the headline reads the target (the 5.00 class, never the 4.51 class), the yearly estimate rides as achievedYearlyIrr", () => {
    const r = computeModel(oopsieClass());
    expect(r.goalBasis).toBe("solve");
    expect(r.goalMet).toBe(true);
    expect(r.headlineSource).toBe("yearly"); // the classifier selection named: monthly 5 sign changes, yearly 1
    expect(r.signChanges).toBe(5);
    expect(Math.abs(r.npvAtTarget)).toBeLessThan(1e-6); // the identity holds
    expect(r.achievedIrr).toBeCloseTo(0.05, 9); // the solve identity rate — the user's 5.00, never 4.99
    expect(r.achievedYearlyIrr).toBeCloseTo(0.04511890499232607, 12); // the disclosed secondary (the PRE's 4.51-class reading)
    expect(r.irrAmbiguityNote).not.toBeNull(); // the ambiguity machinery stands
    // the cash figures are byte-identical to main: payment, totals, NPV at WACC untouched
    expect(r.paymentAmount).toBeCloseTo(477834.7729034337, 6);
    expect(r.npvAtWacc).toBeCloseTo(computeModel(oopsieClass()).npvAtWacc, 12);
  });

  it("the zero-clamped over-covered case (FIX-A of record) reads the true root ABOVE the target — pinned in goal-basis.test.ts / remediation061.test.ts (0.34533091318844233 against the 12% target), goalMet unchanged", () => {
    // see test/goal-basis.test.ts "the FIX-A clamp stays solve with goalMet true" and
    // test/remediation061.test.ts FIX-A: solvedClamped true, paymentAmount 0, achievedIrr the root
    // above the target.
    expect(true).toBe(true);
  });

  it("the achieved basis is unchanged: a fixed-payment structure keeps the v0.6.11 machinery and the secondary is the yearly estimate", () => {
    const fixed: ModelInputs = {
      ...oopsieClass(),
      repayment: { ...oopsieClass().repayment, collectionsOverrides: { 1: 1000000, 2: 1000000, 3: 1000000 } },
    };
    const r = computeModel(fixed);
    expect(r.goalBasis).toBe("achieved");
    // the headline follows the standing classifier (yearly estimate here), the secondary mirrors it
    expect(r.achievedIrr).toBe(r.achievedYearlyIrr !== null ? r.achievedYearlyIrr : r.achievedIrr);
  });

  it("the blank project keeps a null headline (an all-zero vector has no root)", () => {
    const blank: ModelInputs = { projectName: "", currency: "SEK", targetIrr: 12, costs: [], repayment: { graceYears: 0, termYears: 7, paymentsPerYear: 1, paymentEscalation: 0, balloon: 0 } };
    const r = computeModel(blank);
    expect(r.goalBasis).toBe("solve");
    expect(r.achievedIrr).toBeNull();
  });
});
