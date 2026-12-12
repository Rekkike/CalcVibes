// The OOPSIE-class fixture of record (directive at docs/directives/oopsie-fixture-of-record.md,
// the user's ruling 2026-12-12, ledger Supplement 58). SANITIZED: the user's project CLASS, never
// their figures, names or labels — the shape of record, not the data. The class: a grant and an
// interest-free funding loan interleaved with capex during the construction years; several
// contracts with overlapping start years and staggered terms; collections beginning after
// construction; a horizon past 24 years (the two-band grid class); a monthly vector with more
// than one sign change whose yearly aggregate re-counts at or below one (the yearly-headline
// class); and a construction year where inflow and cost are both material with a near-zero net
// (the composition class). This fixture is the standing chunk-0 baseline: every future
// directive's PRE register demonstrates red on current main against this fixture first.
import type { ModelInputs } from "../src/types.js";

export function oopsieFixtureOfRecord(): ModelInputs {
  return {
    projectName: "Fixture of record (sanitized)",
    currency: "SEK",
    targetIrr: 5,
    costs: [
      { id: "c1", name: "Construction phase A", category: "capex", amount: 24000000, startYear: 1, durationYears: 0, escalation: 0 },
      { id: "c2", name: "Construction phase B", category: "capex", amount: 8000000, startYear: 2, durationYears: 0, escalation: 0 },
      { id: "c3", name: "Construction phase C", category: "capex", amount: 28000000, startYear: 3, durationYears: 0, escalation: 0 },
    ],
    repayment: { graceYears: 0, termYears: 25, paymentsPerYear: 12, paymentEscalation: 0, balloon: 0 },
    contracts: [
      { id: "k1", label: "Anchor lease", startYear: 4, termYears: 25, paymentsPerYear: 12, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "solved", reinvestments: [] },
      { id: "k2", label: "Secondary lease", startYear: 4, termYears: 12, paymentsPerYear: 12, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "evaluated", evaluatedPayment: 120000, reinvestments: [] },
      { id: "k3", label: "Extension lease", startYear: 6, termYears: 18, paymentsPerYear: 4, graceYears: 0, escalationPerYear: 0, balloon: 0, mode: "evaluated", evaluatedPayment: 60000, reinvestments: [] },
    ],
    funding: {
      rows: [
        { id: "g1", label: "Public grant", kind: "grant", amount: 8000000, year: 1 },
        { id: "l1", label: "Interest-free loan", kind: "interest-free-loan", amount: 8000000, year: 2, termYears: 3, repaymentStartYear: 4 },
      ],
    },
  };
}
