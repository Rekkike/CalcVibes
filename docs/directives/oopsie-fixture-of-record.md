# Directive — the OOPSIE-class fixture of record (the standing test-corpus upgrade)

Provenance: the user's ruling 2026-12-12 (ledger Supplement 58). The v0.6.24-series walkthrough findings exposed a class gap: the repo's fixtures never exercised the user's project shape, so the headline inconsistency (W38) and the cashflow-row defects (W39) surfaced only at the live walkthrough, one full cycle after each shipped pass. The vehicle, ruled by the user: a standing fixture of record enters the test corpus, and every future pass's red proofs run against it before shipping.

## Task A — the fixture (test data only)

A SANITIZED project fixture of the user's project CLASS, not their data: a grant and an interest-free funding loan interleaved with capex during the construction years; several contracts with overlapping start years and staggered terms; collections beginning after construction; a horizon past 24 years (the two-band grid class); a monthly vector with more than one sign change whose yearly aggregate re-counts at or below one sign change (the yearly-headline class); and construction years where the inflow and the cost are both material with a near-zero net (the composition class). NEVER the user's actual figures, names or labels: the shape of record, not the data.

## Task B — the core pins (test suites only)

On the solved fixture: goalBasis "solve", goalMet true, achievedIrr the target (the solve identity rate), achievedYearlyIrr the yearly-aggregate estimate (strictly below the target, the disclosed secondary), headlineSource "yearly", the ambiguity note present, npvAtTarget at the identity. The fixture's own golden literals pinned at full precision (totalCost, paymentAmount, totalCollected, the solved headline, the secondary), so every future pass no-drifts against them.

## Task C — the web pins (test suites only)

On the same fixture, both routes (the screen renders and the print trace): the deal rows layout (the boxes, the glance section, the full-width cashflow); the component composition in the both-component years (the green inflow above, the red outflow below, the net never drawn in such years); the full-width continuous zero line; the minimum tick on the near-zero years; the forced year labels; the events strip (each contract's own-row start jump, the last-payment end years); the two-band grids at the long span with every year column; the ambiguity note riding the tile and the target chart; the yearly estimate displayed as the disclosed secondary, never the headline; the green rule (the displayed figure meets the target).

## Walls and the vehicle

NOTHING IN core/src or web/src: test data and test suites only; NO VERSION change (the bundle untouched, nothing user-facing ships); every touched file named; halt-and-disclose on any contradiction. The fixture becomes the standing chunk-0 baseline: every future directive's PRE register demonstrates red on current main against this fixture first. Branch wip/oopsie-fixture-of-record cut from the main tip after the v0.6.24.1 merge; TRUE merge via PR, no squash, no tag; CI green. The SPECIFICATION changelog entry seats at the controller's grading.
