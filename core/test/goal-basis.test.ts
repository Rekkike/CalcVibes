import { describe, expect, it } from "vitest";
import { computeModel, solveTerm } from "../src/engine.js";
import type { ModelInputs } from "../src/types.js";
import { templateLike } from "./_shared.js";
import template from "../../data/template-project.json";

// v0.6.24 Task A (W30): the goal basis of record. goalBasis is "solve" exactly when the engine ran the
// payment solve; on that basis goalMet is the solve-identity check npvAtTarget >= -1e-6*max(1,
// |costNpvWithOperating|); on "achieved" the standing rule. Cash figures are byte-identical (the golden
// battery stands); only the additive field and the flag rule change.

// The user's case of record class: a solved structure with interleaved costs (sign changes > 1, the
// ambiguity note present) whose yearly display estimator misses the target while the solve identity
// holds — on main this read goalMet false with no goalBasis (PRE observed red in chunk 0).
const solvedNonConventional = (): ModelInputs => ({
  ...templateLike(),
  targetIrr: 8,
  costs: [
    ...templateLike().costs,
    { id: "late", name: "Late interleaved CAPEX", category: "capex", amount: 4000000, startYear: 5, durationYears: 0, escalation: 0 },
  ],
  repayment: { ...templateLike().repayment, termYears: 10, paymentsPerYear: 1, firstCollectionYear: 2 },
});

const profileCase = (): ModelInputs => ({
  ...templateLike(),
  repayment: { ...templateLike().repayment, collectionsOverrides: { 4: 900000, 5: 900000, 6: 900000 } },
});

const tariffStableCase = (): ModelInputs => ({
  ...templateLike(),
  tariff: { mode: "stable", escalationPerYear: 2, rows: [{ id: "r1", label: "Lift", weight: 1, lifts: [0, 0, 0, 100, 100, 100] }], fixedAnnualAmount: null, manualPrices: null },
});

const contractsSolvedCase = (): ModelInputs => ({
  ...templateLike(),
  repayment: { ...templateLike().repayment, termYears: 7 },
  contracts: [
    { id: "k1", label: "Anchor", startYear: 4, termYears: 6, paymentsPerYear: 1, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "solved" },
  ],
});

const contractsAllEvaluatedCase = (): ModelInputs => ({
  ...templateLike(),
  contracts: [
    { id: "k1", label: "Anchor", startYear: 4, termYears: 6, paymentsPerYear: 1, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "evaluated", evaluatedPayment: 1000000 },
  ],
});

const leveragedCase = (): ModelInputs => ({
  ...templateLike(),
  financing: { enabled: true, sharePct: 60, debtRatePct: 6, termYears: 7, graceYears: 0, serviceStartYear: null, amortization: "annuity", leveragedSolve: true, perLineSharePct: {} },
});

// The FIX-A clamped fixture (remediation061 of record): the raw solve is negative, clamped to zero.
const fixACase = (): ModelInputs => ({
  projectName: template.projectName,
  currency: "SEK",
  targetIrr: template.targetIrr,
  costs: template.costs.map((c) => ({ ...c, category: c.category as "recurring" | "capex" })),
  repayment: { ...template.repayment, termYears: 7, paymentsPerYear: 1 },
  operatingLines: template.operatingLines ?? [],
  maintenance: { mode: "off" },
  appraisal: { wacc: 8, financeRate: 6, reinvestmentRate: 6, residual: { mode: "amount", amount: 100000000, year: 10 } },
  contracts: [
    { id: "k1", label: "Anchor tenant", startYear: 4, termYears: 29, paymentsPerYear: 1, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "evaluated", evaluatedPayment: 1000000 },
    { id: "k2", label: "Top-up", startYear: 4, termYears: 3, paymentsPerYear: 1, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "solved" },
  ],
} as ModelInputs);

describe("v0.6.24 Task A: the goal basis", () => {
  it("the Mode A solved annuity reads basis solve and goalMet by the identity", () => {
    const r = computeModel(templateLike());
    expect(r.goalBasis).toBe("solve");
    expect(r.goalMet).toBe(true);
    expect(Math.abs(r.npvAtTarget)).toBeLessThan(1e-6);
  });

  it("the user's case of record: solved non-conventional structure (sign changes > 1, ambiguity note) reads solve + goalMet true at the identity, with the conditional headline unchanged", () => {
    const r = computeModel(solvedNonConventional());
    expect(r.paymentAmount).not.toBeNull();
    expect(r.signChanges).toBeGreaterThan(1);
    expect(r.irrAmbiguityNote).not.toBeNull();
    const tol = 1e-6 * Math.max(1, Math.abs(r.costNpv));
    expect(r.npvAtTarget).toBeGreaterThanOrEqual(-tol);
    expect(r.goalBasis).toBe("solve");
    expect(r.goalMet).toBe(true); // the PRE of record: false on main under the achieved rule (achievedIrr null)
    // v0.6.24.1 Task A re-anchor: on the solve basis the headline reads the solve identity rate
    // (the target to bisection precision) even when the monthly estimator is ambiguous; the
    // yearly-aggregate estimate rides as the disclosed secondary.
    expect(r.achievedIrr).toBeCloseTo(0.08, 9);
    expect(r.achievedYearlyIrr).toBeNull(); // the case of record's aggregate re-counts above one sign change
    expect(r.headlineSource).toBeDefined();
  });

  it("cash figures are byte-identical on the case of record: the money pins stand", () => {
    const r = computeModel(solvedNonConventional());
    expect(r.totalCost).toBeCloseTo(11849860, 6);
    expect(r.paymentAmount).toBeCloseTo(1563872.6243368236, 6); // the solved payment literal, unchanged from main
    expect(typeof r.npvAtWacc).toBe("number");
    expect(r.collectionsGrid.length).toBeGreaterThan(0);
  });

  it("profile mode reads achieved and keeps the standing goalMet rule", () => {
    const r = computeModel(profileCase());
    expect(r.goalBasis).toBe("achieved");
    expect(r.paymentAmount).toBeNull();
    expect(r.goalMet).toBe(r.achievedIrr !== null && (r.achievedIrr as number) >= 12 / 100 - 1e-9);
  });

  it("Mode C (fixed payment) reads achieved", () => {
    const r = computeModel(templateLike(), { fixedPayment: 500000 });
    expect(r.goalBasis).toBe("achieved");
    expect(r.goalMet).toBe(r.achievedIrr !== null && (r.achievedIrr as number) >= 12 / 100 - 1e-9);
  });

  it("tariff collection modes (stable) read achieved", () => {
    const r = computeModel(tariffStableCase());
    expect(r.goalBasis).toBe("achieved");
    expect(r.paymentAmount).toBeNull();
  });

  it("tariff decompose solves the annuity and reads solve", () => {
    const r = computeModel({
      ...templateLike(),
      tariff: { mode: "decompose", escalationPerYear: 2, rows: [{ id: "r1", label: "Lift", weight: 1, lifts: [100, 100, 100, 100, 100, 100, 100, 100] }], fixedAnnualAmount: null, manualPrices: null },
    });
    expect(r.goalBasis).toBe("solve");
    expect(r.paymentAmount).not.toBeNull();
    expect(r.goalMet).toBe(true);
  });

  it("contracts mode with a solved contract reads solve; the all-evaluated portfolio reads achieved", () => {
    const rs = computeModel(contractsSolvedCase());
    expect(rs.goalBasis).toBe("solve");
    expect(rs.paymentAmount).not.toBeNull();
    const re = computeModel(contractsAllEvaluatedCase());
    expect(re.goalBasis).toBe("achieved");
    expect(re.paymentAmount).toBeNull();
  });

  it("the leveraged solve reads solve; the FIX-A clamp stays solve with goalMet true (precedent unchanged)", () => {
    const rl = computeModel(leveragedCase());
    expect(rl.goalBasis).toBe("solve");
    expect(rl.leveragedSolve).toBe(true);
    // disclosed: the leveraged solve guarantees the EQUITY return, so the project npvAtTarget is not
    // the identity; the flag follows the ruled identity check on the solve basis.
    expect(rl.goalMet).toBe(rl.npvAtTarget >= -1e-6 * Math.max(1, Math.abs(rl.costNpv)));
    const rf = computeModel(fixACase());
    expect(rf.goalBasis).toBe("solve");
    expect(rf.solvedClamped).toBe(true);
    expect(rf.paymentAmount).toBe(0);
    // v0.6.24.1 Task A: on the clamped solve basis the headline is the identity root ABOVE the
    // target (npvAtTarget > 0), not the target itself
    expect(rf.achievedIrr).toBeCloseTo(0.380456323097486, 12); // this fixture's identity root above the 12% target
    expect(rf.goalMet).toBe(true); // FIX-A outcome unchanged; npvAtTarget > 0 subsumes
    expect(rf.totalCollected).toBe(129000000); // 29 x 1M evaluated + 100M residual
  });

  it("Mode B (solveTerm) wraps a solve-basis ModelResult", () => {
    const st = solveTerm(templateLike(), 300000);
    expect(st.result.goalBasis).toBe("solve");
    expect(st.result.goalMet).toBe(true);
  });

  it("red-proof pin of the achieved rule: a raised target on an achieved basis still reads goalMet false", () => {
    const r = computeModel({ ...profileCase(), targetIrr: 60 });
    expect(r.goalBasis).toBe("achieved");
    expect(r.goalMet).toBe(false); // the standing rule, never the identity rule, governs here
  });
});
