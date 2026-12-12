import type { AppraisalParams, ModelInputs } from "../../../core/src/types.js";
import { percentForDisplay, moneyForDisplay, roundForDisplay, dscrTwoForDisplay } from "../engine.js";
import type { CurrencyCode, EntryUnit } from "../engine.js";
import { MoneyEditor } from "../MoneyEditor.js";
import { TermGloss } from "../TermGloss.js";

export function AppraisalSection(props: {
  inputs: ModelInputs;
  setAppraisal: (patch: Partial<AppraisalParams>) => void;
  result: import("../../../core/src/types.js").ModelResult | null;
  entryUnit: EntryUnit;
}) {
  const { inputs, setAppraisal, result, entryUnit } = props;
  const currency = (inputs.currency as CurrencyCode) ?? "SEK";
  const money = (v: number) => moneyForDisplay(v, currency, entryUnit);
  const a = inputs.appraisal ?? { wacc: 8, financeRate: 6, reinvestmentRate: 6, residual: { amount: 0, year: 10 } };
  // v0.6.13 Task D (AUD-12): the engine reads the residual posture before the mode, so the
  // section reads the effective mode through the same derivation, and the select writes the
  // full dual-seam state: the chosen mode with the shadowing posture dropped (the engine then
  // derives the posture from the mode and the amount, on this edit and on every later one).
  const effectiveMode: "calculated" | "amount" = a.residual.posture !== undefined
    ? (a.residual.posture === "book-value" ? "calculated" : "amount")
    : (a.residual.mode ?? "amount");
  const setResidualMode = (mode: "calculated" | "amount") => {
    const { posture: _shadow, ...rest } = a.residual;
    setAppraisal({ residual: { ...rest, mode } });
  };
  const num = (key: "wacc" | "financeRate" | "reinvestmentRate") => (e: { target: { value: string } }) =>
    setAppraisal({ [key]: parseFloat(e.target.value) || 0 } as Partial<AppraisalParams>);
  return (
    <section data-testid="appraisal">
      <h2>Appraisal</h2>
      <label>WACC (%) <input data-field="wacc" type="number" value={a.wacc} onChange={num("wacc")} /></label>
      <TermGloss term="WACC" />
      <label>Finance rate (%) <input data-field="financeRate" type="number" value={a.financeRate} onChange={num("financeRate")} /></label>
      <label>Reinvestment rate (%) <input data-field="reinvestmentRate" type="number" value={a.reinvestmentRate} onChange={num("reinvestmentRate")} /></label>
      <h3>Residual value (terminal inflow on the collections side)</h3>
      <label>Residual mode{" "}
        <select data-field="residualMode" value={effectiveMode} onChange={(e) => setResidualMode(e.target.value as "calculated" | "amount")}>
          <option value="calculated">Calculated (the remaining book value at the residual year)</option>
          <option value="amount">Set amount (a known sale value)</option>
        </select>
      </label>
      {effectiveMode !== "calculated" && (
        <label>Residual amount <MoneyEditor dataField="residualAmount" value={a.residual.amount} entryUnit={entryUnit} onChange={(v) => setAppraisal({ residual: { ...a.residual, amount: v } })} /></label>
      )}
      <label>Residual year <input data-field="residualYear" type="number" value={a.residual.year} onChange={(e) => setAppraisal({ residual: { ...a.residual, year: parseFloat(e.target.value) || 0 } })} /></label>
      {result !== null && effectiveMode === "calculated" && result.bookView !== undefined && (
        <p data-testid="residual-derivation" className="muted">The calculated residual is the remaining book value at the residual year: {money(result.bookView.remainingBookValueAtResidualYear)}.</p>
      )}
      {result !== null && effectiveMode === "amount" && result.bookView !== undefined && result.bookView.gainOrLossOnSale !== 0 && (
        <p data-testid="residual-gain-loss" className="muted">The set amount differs from the remaining book value; the gain or loss on sale is {money(result.bookView.gainOrLossOnSale)}.</p>
      )}
      {result !== null && (
        <dl data-testid="appraisal-summary">
          <dt>NPV at target IRR (solver identity, discounted)</dt><dd data-stat="npvAtTarget">{money(result.npvAtTarget)}</dd>
          <TermGloss term="NPV" />
          <dt>NPV at WACC (discounted)</dt><dd data-stat="npvAtWacc">{money(result.npvAtWacc)}</dd>
          <dt>NPV of collections at WACC (discounted)</dt><dd data-stat="npvCollectionsAtWacc">{money(result.npvCollectionsAtWacc)}</dd>
          <dt>NPV of costs at WACC (discounted)</dt><dd data-stat="npvCostsAtWacc">{money(result.npvCostsAtWacc)}</dd>
          <dt>Profitability index (NPV collections at WACC / NPV costs at WACC)</dt>
          <dd data-stat="profitabilityIndex">{result.profitabilityIndex === null ? "—" : dscrTwoForDisplay(result.profitabilityIndex)}</dd>
          <dt>Payback, nominal (years)</dt><dd data-stat="paybackYears">{result.paybackYears === null ? "—" : roundForDisplay(result.paybackYears, 5)}</dd>
          <dt>Payback, discounted at WACC (years)</dt>
          <dd data-stat="discountedPaybackYears">{result.discountedPaybackYears === null ? "—" : roundForDisplay(result.discountedPaybackYears, 5)}</dd>
          {/* v0.6.24 Task C (W31): the label interpolates the configured rates; the hardcoded 6/6 retired */}
          <dt data-stat="mirr-label">MIRR (finance {a.financeRate}, reinvest {a.reinvestmentRate} as configured)</dt><dd data-stat="mirr">{percentForDisplay(result.mirr)}</dd>
          <TermGloss term="MIRR" />
          {/* v0.6.24.1 Task B: the headline achieved figure and the disclosed yearly-aggregate secondary */}
          <dt>Achieved IRR (headline)</dt><dd data-stat="achievedIrr">{result.achievedIrr === null ? "—" : percentForDisplay(result.achievedIrr, 2)}</dd>
          <dt>Yearly-aggregate IRR estimate (secondary)</dt><dd data-stat="achievedYearlyIrr">{result.achievedYearlyIrr === null ? "—" : percentForDisplay(result.achievedYearlyIrr, 2)}</dd>
          <dt>Goal check (engine)</dt><dd data-stat="goalMet">{result.goalMet ? "Target achieved" : "Target not achieved"}</dd>
        </dl>
      )}
    </section>
  );
}
