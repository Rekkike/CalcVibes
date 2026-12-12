import type { LineTotal, YearlyRow } from "../../core/src/types.js";
import type { DeckFlow, DeckGantt, DeckGrid, DeckWaterfall } from "./deck.js";
import { percentOneForDisplay } from "./engine.js";

export const CHART_COLORS = {
  costBar: "#fb7185",
  inflowBar: "#34d399",
  cumulative: "#0074ba",
  accentBar: "#0074ba",
};

export const STAGE_CHART_COLORS = {
  gridline: "rgba(148,163,184,0.16)",
  axisText: "#e2e8f0",
  zeroLine: "rgba(148,163,184,0.45)",
  // v0.6.9 Task H (finding W30): the stage accent — 8.01:1 on the always-dark stage
  // (#081c33), computed with the WCAG relative-luminance formula. The app keeps #0074ba
  // on its card surfaces (4.99:1 against white); the deck chart surfaces consume the stage accent.
  accent: "#38bdf8",
};

export const STAGE_GOLD = "#e8b84b";

export function SignedCashflowChart(props: {
  yearly: YearlyRow[];
  labelFor: (year: number) => string;
  valueFor: (v: number) => string;
}) {
  const { yearly, labelFor, valueFor } = props;
  const cum = yearly.map((y) => y.cumulative);
  const maxAbove = Math.max(...yearly.map((y) => y.inflow), ...cum, 0);
  const maxBelow = Math.max(...yearly.map((y) => y.cost), ...cum.map((v) => -v), 0);
  const span = Math.max(1e-12, maxAbove + maxBelow);
  const yFor = (v: number) => 100 - ((v + maxBelow) / span) * 100;
  const barW = 100 / Math.max(1, yearly.length * 2);
  const xFor = (i: number) => (i / Math.max(1, yearly.length)) * 100;
  const peakCostIdx = yearly.reduce((bi, y, i) => (y.cost > yearly[bi].cost ? i : bi), 0);
  const peakInflowIdx = yearly.reduce((bi, y, i) => (y.inflow > yearly[bi].inflow ? i : bi), 0);
  const zeroCrossIdx = cum.findIndex((v, i) => i > 0 && cum[i - 1] < 0 && v >= 0);
  const linePoints = cum.map((v, i) => `${xFor(i).toFixed(2)},${yFor(v).toFixed(2)}`).join(" ");
  const points = yearly.map((y, i) => {
    const base = xFor(i);
    return { cost: `${base.toFixed(2)},${yFor(0).toFixed(2)} ${base.toFixed(2)},${yFor(-y.cost).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(-y.cost).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(0).toFixed(2)}`, inflow: `${base.toFixed(2)},${yFor(0).toFixed(2)} ${base.toFixed(2)},${yFor(y.inflow).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(y.inflow).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(0).toFixed(2)}` };
  });
  return (
    <div data-testid="signed-cashflow" className="chart-block app-chart signed-cashflow">
      <div className="cashflow-peaks">
        <span data-testid="column-peak-cost" className={yearly[peakCostIdx] && yearly[peakCostIdx].cost > 0 ? "column-peak" : "column-peak hidden-peak"}>{yearly[peakCostIdx] && yearly[peakCostIdx].cost > 0 ? `Cost peak ${valueFor(yearly[peakCostIdx].cost)}` : "\u00a0"}</span>
        <span data-testid="column-peak-inflow" className={yearly[peakInflowIdx] && yearly[peakInflowIdx].inflow > 0 ? "column-peak inflow-peak" : "column-peak inflow-peak hidden-peak"}>{yearly[peakInflowIdx] && yearly[peakInflowIdx].inflow > 0 ? `Inflow peak ${valueFor(yearly[peakInflowIdx].inflow)}` : "\u00a0"}</span>
      </div>
      <div className="signed-cashflow-frame">
        <span data-testid="line-start-value" className="line-endpoint signed-top-value">{valueFor(cum[0] ?? 0)}</span>
        <span data-testid="line-end-value" className="line-endpoint signed-top-value">{valueFor(cum[cum.length - 1] ?? 0)}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="signed-svg">
          <line data-testid="zero-baseline" x1={0} x2={100} y1={yFor(0).toFixed(2)} y2={yFor(0).toFixed(2)} stroke="var(--line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {yearly.map((y, i) => (
            <polygon key={"c" + y.year} data-chart-bar="cost" data-bar-year={y.year} data-signed="below" points={points[i].cost} fill={CHART_COLORS.costBar} />
          ))}
          {yearly.map((y, i) => (
            <polygon key={"i" + y.year} data-chart-bar="inflow" data-bar-year={y.year} data-signed="above" points={points[i].inflow} fill={CHART_COLORS.inflowBar} />
          ))}
          <polyline data-chart-line="cumulative" points={linePoints} fill="none" stroke={CHART_COLORS.cumulative} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="line-years">
        <span data-testid="column-year-label-first" className="column-year-label">{labelFor(yearly[0]?.year ?? 1)}</span>
        {zeroCrossIdx > 0 && (
          <span data-testid="line-zero-crossing" className="column-year-label">zero at {labelFor(yearly[zeroCrossIdx].year)}</span>
        )}
        <span data-testid="column-year-label-last" className="column-year-label">{labelFor(yearly[yearly.length - 1]?.year ?? yearly.length)}</span>
      </div>
    </div>
  );
}

export function CompositionRows(props: {
  lineTotals: LineTotal[];
  valueFor: (total: number) => string;
  kicker?: string;
  accent?: string;
}) {
  const { lineTotals, valueFor, kicker, accent } = props;
  const barFill = accent ?? CHART_COLORS.accentBar;
  const total = Math.max(1e-12, lineTotals.reduce((a, l) => a + l.total, 0));
  const rows = lineTotals.map((l) => ({ ...l, sharePct: l.total / total }));
  return (
    <div data-testid="composition-rows" className="chart-block">
      {kicker !== undefined && <p data-testid="chart-kicker" className="chart-kicker">{kicker}</p>}
      {rows.map((r) => (
        <div key={r.id} data-composition-row={r.id} className="composition-row">
          <span data-row-label="name" className="row-name">{r.name}</span>
          {/* v0.6.9 Task E (finding W27): the share renders at one decimal — the integer form's
              accumulation to 101 percent on the port was the finding. v0.6.10 (disclosed): on
              the shore-power program fixture the one-decimal shares sum to 100.1 (16.5+24.5+
              22.3+27.8+4.5+4.5); the one-decimal rounding residue is honest and disclosed,
              never smoothed or re-weighted. */}
          <span data-row-label="share" className="row-share">{(Math.round(r.sharePct * 1000) / 10).toFixed(1)}%</span>
          <div className="row-bar-track">
            <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="row-bar-svg">
              <rect x={0} y={0} width={100 * r.sharePct} height={8} fill={barFill} rx={2} />
            </svg>
          </div>
          <span data-row-label="value" className="row-value">{valueFor(r.total)}</span>
        </div>
      ))}
    </div>
  );
}

// v0.6.8 Task G (finding W23): the scenarios comparison chart — zero-based comparison bars with
// direct labels (the parameter label and the payment value), no composition-share column. It
// reuses the established chart vocabulary (the scenario target bars class); no chart library.
export function ScenarioComparisonBars(props: {
  data: { label: string; value: number }[];
  valueFor: (v: number) => string;
  kicker?: string;
}) {
  const { data, valueFor, kicker } = props;
  const max = Math.max(1e-12, ...data.map((d) => Math.abs(d.value)));
  return (
    <div data-testid="scenario-comparison-chart" className="chart-block scenario-comparison-chart">
      {kicker !== undefined && <p data-testid="chart-kicker" className="chart-kicker">{kicker}</p>}
      {data.map((d) => (
        <div key={d.label} data-scenario-comparison-row={d.label} className="scenario-comparison-row">
          <span data-scenario-label={d.label} className="row-name">{d.label}</span>
          <div className="row-bar-track">
            <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="row-bar-svg">
              {/* v0.6.9 Task H (finding W30): the deck-only comparison bars consume the stage accent
                  (8.01:1 on the stage); the app keeps #0074ba on its card surfaces. */}
              <rect x={0} y={0} width={100 * (Math.abs(d.value) / max)} height={8} fill={STAGE_CHART_COLORS.accent} rx={2} />
            </svg>
          </div>
          <span data-scenario-value={d.label} className="row-value">{valueFor(d.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function bucketWidthFor(yearCount: number, cap: number): number {
  for (const w of [1, 2, 5, 10]) {
    if (Math.ceil(yearCount / w) <= cap) return w;
  }
  return Math.ceil(yearCount / cap);
}

export function bucketSeries(values: number[], cap: number): { buckets: number[]; width: number } {
  const width = bucketWidthFor(values.length, cap);
  const buckets: number[] = [];
  for (let i = 0; i < values.length; i += width) {
    let sum = 0;
    for (let j = i; j < Math.min(values.length, i + width); j++) sum += values[j];
    buckets.push(sum);
  }
  return { buckets, width };
}

export const DONUT_COLORS = ["#0074ba", "#059669", "#b45309", "#7c3aed", "#db2777", "#0891b2", "#65a30d", "#c2410c"];

// v0.6.18 Task B: each label carries its share of the ring's OWN total, one decimal. The deck passes the
// share composed in the deck model; the workspace ring (no deck model) formats the same fraction the arc
// draws through the same percentOneForDisplay formatter.
export function CompositionDonut(props: {
  lineTotals: (LineTotal & { share?: string })[];
  valueFor: (total: number) => string;
}) {
  const { lineTotals, valueFor } = props;
  const total = Math.max(1e-12, lineTotals.reduce((a, l) => a + l.total, 0));
  const cx = 60, cy = 60, r = 46, ringWidth = 22, rMid = r - ringWidth / 2;
  let acc = 0;
  const arcs = lineTotals.map((l, i) => {
    const frac = l.total / total;
    const start = (acc / total) * 2 * Math.PI - Math.PI / 2;
    acc += l.total;
    const end = (acc / total) * 2 * Math.PI - Math.PI / 2;
    const large = end - start > Math.PI ? 1 : 0;
    const x1 = cx + rMid * Math.cos(start), y1 = cy + rMid * Math.sin(start);
    const x2 = cx + rMid * Math.cos(end), y2 = cy + rMid * Math.sin(end);
    const d = frac >= 0.9999
      ? `M ${cx + rMid} ${cy} A ${rMid} ${rMid} 0 1 1 ${cx - rMid - 0.01} ${cy} A ${rMid} ${rMid} 0 1 1 ${cx + rMid} ${cy}`
      : `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rMid} ${rMid} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
    return { id: l.id, name: l.name, total: l.total, frac, d, color: DONUT_COLORS[i % DONUT_COLORS.length], share: l.share ?? percentOneForDisplay(frac) };
  });
  return (
    <div data-testid="composition-donut" className="chart-block composition-donut">
      <div className="donut-geometry">
        <svg viewBox="0 0 120 120" aria-hidden="true" className="donut-svg">
          {arcs.map((a) => (
            <path key={a.id} data-donut-segment={a.id} d={a.d} fill="none" stroke={a.color} strokeWidth={ringWidth} />
          ))}
          <circle data-testid="donut-center" cx={cx} cy={cy} r={r - ringWidth - 2} fill="none" stroke="none" />
        </svg>
        <span data-testid="donut-center-total" className="donut-center-total">{valueFor(total)}</span>
      </div>
      <ul className="donut-labels">
        {arcs.map((a) => (
          <li key={a.id} data-testid="donut-label" data-donut-label={a.id} className="donut-label">
            <span data-testid="donut-swatch" className="donut-swatch" style={{ background: a.color }} />
            <span className="row-name">{a.name} {valueFor(a.total)} <span data-donut-share={a.id} className="donut-share">{a.share}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// v0.6.18 Task H1: the recovery bars draw the deck model's per-year series (the annual basis by default; the monthly
// basis only on request) — nothing is bucketed, nothing is recomputed here. A SHORT span draws a few wide bars
// (each capped in width); a LONG span draws one narrow bar per year in a scrollable grid with the year labels
// thinned to every n-th bar and the peak named once. One bar is named by the period note.
// The peak label is wider than its narrow column: a peak in the first third anchors the label at its column's left edge
// (it spills right over the empty labels), one in the last third at the right edge (it spills left), so the figure is
// never clipped by the scroll grid's edge; a peak in the middle stays centred.
const peakEdge = (k: number, n: number): string => (k < n / 3 ? " peak-start" : k >= (2 * n) / 3 ? " peak-end" : "");
export function RecoveryBars(props: {
  series: { label: string; value: number }[];
  peakFor: (value: number) => string;
  kicker?: string;
  periodNote?: string;
  basis?: "annual" | "monthly";
  // v0.6.23 S4: the per-bar value labels, composed by the deck model (one formatted figure per bar);
  // thinned at the same cadence as the year labels, never on the coverage chart.
  values?: string[];
  // v0.6.24 Task E: forced label indexes (first, last, peak, jump years) that always render.
  forced?: number[];
}) {
  const { series, peakFor, kicker, periodNote, basis = "annual", values, forced } = props;
  const max = Math.max(1, ...series.map((d) => d.value));
  const peakIdx = series.findIndex((d) => d.value === Math.max(...series.map((x) => x.value)));
  const labelStep = Math.max(1, Math.ceil(series.length / 12));
  // v0.6.24 Task E: the cadence thins only the quiet years — the forced indexes (first, last, peak,
  // jump years, composed in the deck model) always carry their labels.
  const showLabel = (k: number) => k % labelStep === 0 || (forced !== undefined && forced.includes(k));
  const colMin = basis === "monthly" ? 6 : 26;
  return (
    <div data-testid="recovery-bars" data-basis={basis} className="chart-block">
      {kicker !== undefined && <p data-testid="chart-kicker" className="chart-kicker">{kicker}</p>}
      {periodNote !== undefined && <p data-testid="recovery-period-note" className="muted recovery-period-note">{periodNote}</p>}
      {/* the scrollable grid — the honest-overflow pattern (the app's .editor-scroll), so a long span scrolls
          instead of crowding and the labels never overlap at phone width. */}
      <div data-testid="recovery-scroll" className="recovery-scroll">
        <div className="recovery-grid" style={{ minWidth: `${series.length * colMin}px` }}>
          {series.map((d, k) => (
            <div key={k} data-recovery-column={k} data-bucket-width={1} className="recovery-column">
              <span data-testid="peak-label" className={k === peakIdx && d.value > 0 ? "peak-label" + peakEdge(k, series.length) : "peak-label peak-hidden"}>{k === peakIdx && d.value > 0 ? `${peakFor(d.value)} in ${d.label}` : "\u00a0"}</span>
              {/* v0.6.24 Task D: one fixed viewBox for every bar — the bar height is the true share of
                  the max, so a zero-income year renders NO bar (the old per-bar viewBox filled the svg). */}
              <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true" className="recovery-bar-svg">
                <rect x={0} y={0} width={10} height={Math.max(0, Math.round((d.value / max) * 100))} fill={CHART_COLORS.inflowBar} rx={2} />
              </svg>
              <span data-testid="bar-year-label" {...(!showLabel(k) ? { "data-thinned": "true" } : {})} className="bar-year-label">{showLabel(k) ? d.label : "\u00a0"}</span>
              {values !== undefined && (
                <span data-testid="bar-value-label" {...(!showLabel(k) ? { "data-thinned": "true" } : {})} className="bar-value-label">{showLabel(k) ? values[k] : "\u00a0"}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export function StageReturnsChart(props: {
  yearly: YearlyRow[];
  labelFor: (year: number) => string;
}) {
  const { yearly, labelFor } = props;
  const cum = yearly.map((y) => y.cumulative);
  const maxAbove = Math.max(...yearly.map((y) => y.inflow), ...cum, 0);
  const maxBelow = Math.max(...yearly.map((y) => y.cost), ...cum.map((v) => -v), 0);
  const span = Math.max(1e-12, maxAbove + maxBelow);
  const yFor = (v: number) => 100 - ((v + maxBelow) / span) * 100;
  const barW = 100 / Math.max(1, yearly.length * 2);
  const xFor = (i: number) => (i / Math.max(1, yearly.length)) * 100;
  const zeroCrossIdx = cum.findIndex((v, i) => i > 0 && cum[i - 1] < 0 && v >= 0);
  const linePoints = cum.map((v, i) => `${xFor(i).toFixed(2)},${yFor(v).toFixed(2)}`).join(" ");
  const points = yearly.map((y, i) => {
    const base = xFor(i);
    return { cost: `${base.toFixed(2)},${yFor(0).toFixed(2)} ${base.toFixed(2)},${yFor(-y.cost).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(-y.cost).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(0).toFixed(2)}`, inflow: `${base.toFixed(2)},${yFor(0).toFixed(2)} ${base.toFixed(2)},${yFor(y.inflow).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(y.inflow).toFixed(2)} ${(base + barW).toFixed(2)},${yFor(0).toFixed(2)}` };
  });
  return (
    <div data-testid="stage-returns" className="chart-block stage-returns">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="stage-returns-svg">
        <line data-testid="stage-returns-zero" x1={0} x2={100} y1={yFor(0).toFixed(2)} y2={yFor(0).toFixed(2)} stroke="rgba(148,163,184,0.45)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
        {yearly.map((y, i) => (
          <polygon key={"c" + y.year} data-stage-bar="cost" data-signed="below" points={points[i].cost} fill="rgba(251,113,133,0.85)" />
        ))}
        {yearly.map((y, i) => (
          <polygon key={"i" + y.year} data-stage-bar="inflow" data-signed="above" points={points[i].inflow} fill="rgba(52,211,153,0.85)" />
        ))}
        <polyline data-testid="stage-gold-line" points={linePoints} fill="none" stroke={STAGE_GOLD} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="line-years">
        <span data-testid="stage-returns-first" className="column-year-label">{labelFor(yearly[0]?.year ?? 1)}</span>
        {zeroCrossIdx > 0 && (
          <span data-testid="stage-returns-crossing" className="column-year-label">break-even {labelFor(yearly[zeroCrossIdx].year)}</span>
        )}
        <span data-testid="stage-returns-last" className="column-year-label">{labelFor(yearly[yearly.length - 1]?.year ?? yearly.length)}</span>
      </div>
    </div>
  );
}

export interface WaterfallSegment {
  id: string;
  name: string;
  total: number;
  kind: "capital" | "operating" | "reinvestments";
}

// v0.6.8 Task A (finding W18): the honest cost waterfall. The props are a general segment list —
// the capital lines, then the operating segment, then the reinvestments segment when present — and
// the build closes exactly at the cap (totalCost). The operating and reinvestments segments carry a
// visually distinct class so the investment basis and the operating basis are never conflated.
// v0.6.15: the investment waterfall, repaired. The lower section is the classical stepped columns
// at GROUP level (the named groups, the operating segment, the reinvestments when present): with n
// steps the slot is 100/(n+1) percent; step i renders left = i*slot, width = 0.6*slot, bottom =
// cumulative-before, height = its share of the total (the vertical closure geometry of the delivered
// steps). The total is the (n+1)th column: ground-standing (bottom 0, height 100), the same width, in
// the neutral ink; dotted 1 px connectors carry each step top to the next base and the last top to the
// total; the value labels sit directly above the bar tops; the group names sit under the ground line
// (a wrap is permitted, the full name rides in the title attribute, no ellipsis, no key). Rendered
// from the deck model; nothing is recomputed here.
export function CostWaterfall(props: { waterfall: DeckWaterfall }) {
  const { columns } = props.waterfall;
  const n = columns.length;
  const slot = 100 / Math.max(1, n);
  const steps = columns.filter((c) => c.kind !== "total");
  const total = columns[n - 1];
  return (
    <div data-testid="cost-waterfall" className="chart-block">
      <div className="waterfall-track">
        {steps.map((c, i) => (
          <div key={c.id} data-waterfall-segment={c.id} data-waterfall-kind={c.kind} data-waterfall-step={i} className={"waterfall-segment" + (c.kind === "capital" ? "" : " waterfall-segment-" + c.kind)} style={{ bottom: `${c.bottomPct}%`, height: `${c.heightPct}%`, left: `${i * slot}%`, width: `${0.6 * slot}%` }} />
        ))}
        <div data-waterfall-total="true" data-waterfall-kind="total" data-waterfall-step={steps.length} className="waterfall-total-column" style={{ bottom: "0%", height: "100%", left: `${steps.length * slot}%`, width: `${0.6 * slot}%` }} />
        {steps.map((c, i) => (
          <span key={"conn-" + c.id} data-waterfall-connector={c.id} className="waterfall-connector" style={{ bottom: `${c.bottomPct + c.heightPct}%`, left: `${i * slot + 0.6 * slot}%`, width: `${0.4 * slot}%` }} />
        ))}
        {steps.map((c, i) => (
          <span key={"val-" + c.id} data-testid="waterfall-label" data-waterfall-kind={c.kind} className="waterfall-label waterfall-value" style={{ bottom: `calc(${c.bottomPct + c.heightPct}% + 4px)`, left: `${i * slot}%`, width: `${0.6 * slot}%` }}>{c.value}</span>
        ))}
        <span data-testid="waterfall-total-label" data-waterfall-kind="total" className="waterfall-label waterfall-value" style={{ bottom: "calc(100% + 4px)", left: `${steps.length * slot}%`, width: `${slot}%` }}>{total.name} {total.value}</span>
      </div>
      <div data-waterfall-ground="true" className="waterfall-ground" />
      <div className="waterfall-names">
        {columns.map((c) => (
          <span key={c.id} data-waterfall-name={c.id} title={c.name} className="waterfall-name" style={{ width: `${slot}%` }}>{c.name}</span>
        ))}
      </div>
    </div>
  );
}

// v0.6.15: the ledger waterfall (the upper section) at the individual-line level. Each capital cost
// line is a row: its FULL name (no truncation, no key), a bar floating on the shared left-baseline
// scale at its cumulative position (percent left and width), the value at the bar's end (never
// inside a bar), and the line's share of the TOTAL program cost, muted, at the row end (the one
// full-outflow basis of the slide). The capital subtotal is a hairline row with a tick at the capital
// position; the operating row is the hatched segment; the total is a full-width neutral bar at
// heavier weight; a thin hairline connector carries each bar's end to the next row, and the closure
// edge (the 100 percent line) runs through every row. HTML rows: real text at every width.
export function LedgerWaterfall(props: { waterfall: DeckWaterfall; kicker?: string }) {
  const { rows } = props.waterfall;
  return (
    <div data-testid="ledger-waterfall" className="chart-block ledger">
      {props.kicker !== undefined && <p data-testid="chart-kicker" className="chart-kicker">{props.kicker}</p>}
      {rows.map((r) => (
        <div key={r.id} data-ledger-row={r.id} data-ledger-kind={r.kind} className={"ledger-row ledger-row-" + r.kind}>
          <span data-ledger-label="name" className="ledger-name">{r.name}</span>
          <div className="ledger-track">
            <div data-ledger-edge="true" className="ledger-scale">
              <span data-ledger-bar={r.id} data-ledger-kind={r.kind} className={"ledger-bar ledger-bar-" + r.kind} style={{ left: `${r.startPct}%`, width: `${r.widthPct}%` }} />
              <span data-ledger-value="true" className="ledger-value" style={{ left: `calc(${r.startPct + r.widthPct}% + 6px)` }}>{r.value}</span>
              {r.kind !== "total" && (
                <span data-ledger-connector={r.id} className="ledger-connector" style={{ left: `${r.startPct + r.widthPct}%` }} />
              )}
            </div>
          </div>
          <span data-ledger-share="true" className="ledger-share">{r.share}</span>
        </div>
      ))}
    </div>
  );
}

export function HurdlePlot(props: {
  target: number;
  achieved: number;
  // v0.6.18 (AUD-10): the achieved IRR is null (no solution): no dot, the dash reads
  achievedMissing?: boolean;
  goalMet: boolean;
  solved?: boolean;
}) {
  const { target, achieved, goalMet, solved = false, achievedMissing = false } = props;
  const bound = Math.max(target, achieved) * 1.15;
  const scale = Math.max(1e-12, bound);
  return (
    <div data-testid="hurdle-plot" className="chart-block">
      <div className="hurdle-track">
        <span data-testid="hurdle-target-dot" data-hurdle="target" className="hurdle-dot" style={{ left: `${(target / scale) * 100}%` }} />
        {!achievedMissing && <span data-testid="hurdle-achieved-dot" data-hurdle="achieved" className={"hurdle-dot " + (goalMet ? "tone-ok" : "tone-bad")} style={{ left: `${(achieved / scale) * 100}%` }} />}
      </div>
      <div className="hurdle-labels">
        <span data-testid="hurdle-target-label" className="column-year-label">Target {target.toFixed(2)}%</span>
        <span data-testid="hurdle-margin-label" data-hurdle-mode={solved ? "solved" : "evaluated"} className="column-year-label">{solved ? "solved to the target" : achievedMissing ? "no achieved rate" : goalMet ? "clears the hurdle" : "below the hurdle"}</span>
        <span data-testid="hurdle-achieved-label" className="column-year-label">Achieved {achievedMissing ? "—" : `${achieved.toFixed(2)}%`}</span>
      </div>
    </div>
  );
}

// v0.6.13: the program Gantt (the deck grammar of record — SVG authored in code, no external chart
// library, direct labels, no free-form text). The three phases are horizontal lanes; activities
// are bars within their lane; decision points are full-height vertical gate lines labeled with
// their DP codes; milestones are diamonds each numbered with its composed ordinal; the axis is the shared yearHeader labels. It renders
// the deck model's gantt, never recomputing it.
export const GANTT_SVG = { labelW: 150, plotW: 840, top: 34, rowPad: 6, barH: 18, lineH: 13, barInset: 1.5 };
// The height of one sub-row: the padding, the reserved above-label lines and the bar.
const svgRowH = (lines: number) => GANTT_SVG.rowPad + (lines > 0 ? lines * GANTT_SVG.lineH + 3 : 0) + GANTT_SVG.barH;
// The height of a lane: its stacked sub-rows, never less than its own wrapped label needs.
export const ganttLaneHeight = (lane: DeckGantt["lanes"][number]): number =>
  Math.max(lane.rowLines.reduce((a, l) => a + svgRowH(l), 0) + GANTT_SVG.rowPad, lane.labelLines.length * 15 + 14);

// v0.6.17: the height of one gate-label row
const GATE_ROW_H = 14;
export function GanttChart(props: { gantt: DeckGantt }) {
  const { gantt } = props;
  const { labelW, plotW, top, rowPad, barH, lineH, barInset } = GANTT_SVG;
  const first = gantt.window.firstYear;
  const n = Math.max(1, gantt.window.lastYear - first + 1);
  const colW = plotW / n;
  const xStart = (y: number) => labelW + (y - first) * colW;
  const xMid = (y: number) => labelW + (y - first + 0.5) * colW;
  // v0.6.17: the composed sub-year position of a marker (year columns from the window start)
  const xAt = (pos: number) => labelW + pos * colW;
  const laneTops: number[] = [];
  let cursor = top;
  for (const lane of gantt.lanes) {
    laneTops.push(cursor);
    cursor += ganttLaneHeight(lane);
  }
  const lanesBottom = cursor;
  // v0.6.13.4: a milestone row (one per same-year stack position) is 30 units tall: the diamond, then its
  // ordinal centered beneath it. With no milestone the height stands as before.
  const milestoneRows = gantt.milestones.reduce((a, m) => Math.max(a, m.row + 1), 0);
  // v0.6.17: gate labels stacked on extra rows (the same-year relief) push the milestone area down
  const gateShift = Math.max(0, gantt.gateRows - 1) * GATE_ROW_H;
  const height = (milestoneRows === 0 ? lanesBottom + 44 : lanesBottom + 34 + (milestoneRows - 1) * 30 + 26) + gateShift;
  const step = Math.max(1, Math.ceil(n / 12));
  return (
    <div data-testid="gantt-chart" className="chart-block gantt-chart">
      <svg viewBox={`0 0 ${labelW + plotW + 10} ${height}`} role="img" aria-label="Program timeline" className="gantt-svg">
        {gantt.axis.map((a) => (
          <g key={a.year}>
            <line x1={xStart(a.year)} x2={xStart(a.year)} y1={top} y2={lanesBottom} stroke={STAGE_CHART_COLORS.gridline} />
            {(a.year - first) % step === 0 && (
              <text data-gantt-axis={a.year} x={xMid(a.year)} y={top - 10} textAnchor="middle" fontSize={12} fill={STAGE_CHART_COLORS.axisText}>{a.label}</text>
            )}
          </g>
        ))}
        {gantt.monthGrid !== undefined && gantt.monthGrid.map((p) => (
          <line key={p} data-gantt-month-grid={p} x1={xAt(p)} x2={xAt(p)} y1={top} y2={lanesBottom} stroke={STAGE_CHART_COLORS.gridline} strokeOpacity={0.9} strokeDasharray="2 3" />
        ))}
        <line x1={xStart(first + n)} x2={xStart(first + n)} y1={top} y2={lanesBottom} stroke={STAGE_CHART_COLORS.gridline} />
        {gantt.lanes.map((lane, i) => {
          const laneTop = laneTops[i];
          const laneH = ganttLaneHeight(lane);
          const rowTops: number[] = [];
          let rc = laneTop + rowPad;
          lane.rowLines.forEach((l) => { rowTops.push(rc); rc += svgRowH(l); });
          return (
            <g key={lane.phase} data-gantt-lane={lane.phase} data-lane-rows={lane.rowCount}>
              <line x1={labelW} x2={labelW + plotW} y1={laneTop} y2={laneTop} stroke={STAGE_CHART_COLORS.zeroLine} />
              {lane.labelLines.map((line, k) => (
                <text key={k} data-gantt-lane-label={lane.phase} x={labelW - 10} y={laneTop + laneH / 2 - ((lane.labelLines.length - 1) * 15) / 2 + 4 + k * 15} textAnchor="end" fontSize={13} fill={STAGE_CHART_COLORS.axisText}>{line}</text>
              ))}
              {lane.bars.map((b) => {
                const rowTop = rowTops[b.row];
                const band = lane.rowLines[b.row] > 0 ? lane.rowLines[b.row] * lineH + 3 : 0;
                const bx = xAt(b.left) + barInset;
                const bw = (b.right - b.left) * colW - 2 * barInset;
                const by = rowTop + band;
                return (
                  <g key={b.id} data-gantt-bar={b.id} data-row={b.row} data-label-mode={b.labelMode}>
                    <rect x={bx} y={by} width={bw} height={barH} rx={3} fill={STAGE_CHART_COLORS.accent} />
                    {b.labelMode === "inside" ? (
                      <text data-gantt-label={b.id} x={bx + 5} y={by + barH / 2 + 4} fontSize={11} fill="#081c33">{b.label}</text>
                    ) : (
                      b.lines.map((line, k) => (
                        <text key={k} data-gantt-label={b.id} x={labelW + b.labelLeft * colW} y={rowTop + 11 + k * lineH} fontSize={11} fill={STAGE_CHART_COLORS.axisText}>{line}</text>
                      ))
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
        <line x1={labelW} x2={labelW + plotW} y1={lanesBottom} y2={lanesBottom} stroke={STAGE_CHART_COLORS.zeroLine} />
        {gantt.gates.map((g) => (
          <g key={g.id} data-gantt-gate={g.id} data-gate-code={g.code ?? ""}>
            <line x1={xAt(g.pos)} x2={xAt(g.pos)} y1={top - 6} y2={lanesBottom + 6 + g.row * GATE_ROW_H} stroke={STAGE_GOLD} strokeWidth={2} />
            <text x={xAt(g.pos)} y={lanesBottom + 20 + g.row * GATE_ROW_H} textAnchor="middle" fontSize={12} fill={STAGE_GOLD}>{g.code ?? "Gate"}</text>
          </g>
        ))}
        {gantt.milestones.map((m) => {
          const cx = xAt(m.pos);
          const cy = lanesBottom + 34 + gateShift + m.row * 30;
          return (
            <g key={m.id} data-gantt-milestone={m.id} data-milestone-ordinal={m.ordinal}>
              <polygon points={`${cx},${cy - 7} ${cx + 7},${cy} ${cx},${cy + 7} ${cx - 7},${cy}`} fill="#34d399" />
              <text data-gantt-milestone-number={m.ordinal} x={cx} y={cy + 19} textAnchor="middle" fontSize={12} fontWeight={700} fill={STAGE_CHART_COLORS.axisText}>{m.ordinal}</text>
              <title>{m.tooltip}</title>
            </g>
          );
        })}
      </svg>
      {gantt.caption !== null && <p data-testid="gantt-caption" className="muted">{gantt.caption}</p>}
    </div>
  );
}

// v0.6.22.2 — the flow figure: the COVERAGE BRIDGE, one renderer for the deck slide and the Plan flow surface
// (the print route draws the same composed model in pdf.ts). The deck model composes every percent once
// (composeFlowSlide); nothing financial is recomputed here. The grammar is the deck's waterfall in its row form
// (the ledger rows): one row per step in the coverage order of record, read top to bottom — the collections
// in, each use out in turn, the signed remainder to equity closing the chain. Each row is a text column (the
// step's name and value, then its detail lines: the sources by kind on the collections row, the line count on
// a use row, the surplus and shortfall years on the remainder) beside its track, where the bar floats on the
// one zero-based horizontal axis shared by every row. A dotted connector carries each running level down into
// the next row; the zero line runs through every track. The marks are SVG (the bar, the connector stubs, the
// zero line); the text is HTML (no text inside the chart SVG), wrapping at every width with the figures kept
// whole; no legend. A negative remainder reaches left of the zero line in the bad tone, and the shortfall
// years' line carries the bad tone too (the honest asymmetry: nothing is smoothed or netted out of sight).
export const FLOW_COVERAGE_GEO = {
  // the bar's thickness in px, centered in its track
  barH: 18,
} as const;
// a project-formatter figure kept whole on screen: its separators become non-breaking and a leading minus is
// joined to the figure (display only; the characters the formatter emits are otherwise unchanged)
export const wholeFigure = (v: string) => v.replace(/ /g, "\u00a0").replace(/^-/, "-\u2060");

export function FlowCoverage(props: { flow: DeckFlow }) {
  const { flow } = props;
  const steps = flow.steps;
  const summary = steps.map((s) => `${s.label} ${s.value}`).join(", ");
  return (
    <div data-testid="flow-coverage" data-form="coverage" className="chart-block flow-coverage" role="figure" aria-label={`Coverage bridge: ${summary}`}>
      {steps.map((s, i) => (
        <div key={s.id} data-flow-row={s.id} data-flow-step-kind={s.kind} className={"flow-coverage-row flow-coverage-row-" + s.kind}>
          <div data-flow-name={s.id} className="flow-coverage-text">
            <div className="flow-coverage-head">
              <span className="flow-coverage-label">{s.label}</span>
              <span data-flow-value={s.id} className={"flow-coverage-value" + (s.bad ? " tone-bad" : "")}>{wholeFigure(s.value)}</span>
            </div>
            {s.detail.map((d, k) => (
              <span key={k} data-flow-detail={s.id} data-flow-detail-bad={d.bad ? "true" : "false"} className={"flow-coverage-detail" + (d.bad ? " tone-bad" : "")}>
                {d.label}{d.value !== "" && <> <span className="flow-coverage-figure">{wholeFigure(d.value)}</span></>}
              </span>
            ))}
          </div>
          <div className="flow-coverage-track">
            <svg className="flow-coverage-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line data-flow-zero="true" className="flow-coverage-zero" x1={flow.zeroPct} x2={flow.zeroPct} y1={0} y2={100} vectorEffect="non-scaling-stroke" />
              {i > 0 && (
                <line data-flow-connector-in={s.id} className="flow-coverage-connector" x1={steps[i - 1].endPct} x2={steps[i - 1].endPct} y1={0} y2={50} vectorEffect="non-scaling-stroke" />
              )}
              {i < steps.length - 1 && (
                <line data-flow-connector={s.id} className="flow-coverage-connector" x1={s.endPct} x2={s.endPct} y1={50} y2={100} vectorEffect="non-scaling-stroke" />
              )}
              {/* the bar: a butt-capped stroke on the row's midline, its thickness fixed in px however the row stretches */}
              <line
                data-flow-step={s.id}
                data-flow-bad={s.bad ? "true" : "false"}
                className={"flow-coverage-bar flow-coverage-" + s.kind + (s.bad ? " flow-coverage-bad" : "")}
                x1={s.startPct}
                x2={s.startPct + s.spanPct}
                y1={50}
                y2={50}
                strokeWidth={FLOW_COVERAGE_GEO.barH}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
}

// v0.6.24 Task G (W35) / v0.6.24.1 Tasks C+D: the signed per-year cashflow row — one bar per program
// year over the full span. Task D (W39c): a year with BOTH components nonzero (the engine-emitted
// inflow and cost) draws the GREEN inflow bar above the axis and the RED outflow bar below it, seated
// in the year column — the NET bar never draws in such a year; a single-direction year keeps its
// single signed bar, identical to its component. The value labels seat each component: the inflow
// label above the green bar, the outflow label below the red. Task C (W39a/W39b): ONE full-width
// continuous zero line spans the whole chart (the per-column segments retired), and a near-zero year
// renders an honest minimum tick — its true height at a visible floor, never a full bar. Composed
// once in the deck model; nothing is recomputed here.
export function CashflowBars(props: {
  series: { label: string; value: number }[];
  values?: string[];
  forced?: number[];
  inflows?: number[];
  costs?: number[];
  inflowValues?: string[];
  costValues?: string[];
  kicker?: string;
  periodNote?: string;
}) {
  const { series, values, forced, inflows, costs, inflowValues, costValues, kicker, periodNote } = props;
  const hasComponents = inflows !== undefined && costs !== undefined && inflows.length === series.length && costs.length === series.length;
  const maxAbove = Math.max(0, ...(hasComponents ? inflows! : series.map((d) => d.value)));
  const maxBelow = Math.max(0, ...(hasComponents ? costs! : series.map((d) => -d.value)));
  const span = Math.max(1e-12, maxAbove + maxBelow);
  const zeroY = (maxBelow / span) * 100;
  const labelStep = Math.max(1, Math.ceil(series.length / 12));
  const showLabel = (k: number) => k % labelStep === 0 || (forced !== undefined && forced.includes(k));
  const colMin = 26;
  const SVG_H = 120; // px, fixed so the full-width axis overlay aligns with every column's axis
  const LABEL_H = 14; // px, the value-above slot's fixed height
  const MIN_TICK = 2; // viewBox units: the honest visible floor for a near-zero bar, never a full bar
  const tick = (h: number, v: number) => (v > 0 && h < MIN_TICK ? MIN_TICK : h);
  return (
    <div data-testid="cashflow-bars" data-signed="true" className="chart-block">
      {kicker !== undefined && <p data-testid="chart-kicker" className="chart-kicker">{kicker}</p>}
      {periodNote !== undefined && <p data-testid="recovery-period-note" className="muted recovery-period-note">{periodNote}</p>}
      <div data-testid="recovery-scroll" className="recovery-scroll">
        <div className="recovery-grid cashflow-grid" style={{ minWidth: `${series.length * colMin}px` }}>
          {/* Task C (W39a): one full-width continuous zero line across the entire chart, aligned to
              every column's axis (the per-column segments are retired) */}
          <div data-testid="cashflow-zero-line" className="cashflow-zero-line" style={{ top: `${LABEL_H + (SVG_H * zeroY) / 100}px` }} />
          {series.map((d, k) => {
            const iv = hasComponents ? inflows![k] : Math.max(0, d.value);
            const cv = hasComponents ? costs![k] : Math.max(0, -d.value);
            const both = iv > 0 && cv > 0;
            const hA = tick(maxAbove > 0 ? (iv / maxAbove) * zeroY : 0, iv);
            const hB = tick(maxBelow > 0 ? (cv / maxBelow) * (100 - zeroY) : 0, cv);
            const aboveLabel = both ? (inflowValues !== undefined ? inflowValues[k] : undefined) : (values !== undefined ? values[k] : undefined);
            const belowLabel = both ? (costValues !== undefined ? costValues[k] : undefined) : (values !== undefined ? values[k] : undefined);
            return (
              <div key={k} data-cashflow-column={k} data-signed={both ? "both" : iv > 0 ? "above" : "below"} data-components={both ? "both" : "single"} className="recovery-column">
                <span data-testid="cashflow-value-above" className="bar-value-label cashflow-value-above">{iv > 0 && showLabel(k) && aboveLabel !== undefined ? aboveLabel : "\u00a0"}</span>
                <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true" className="recovery-bar-svg cashflow-bar-svg" style={{ height: `${SVG_H}px` }}>
                  {iv > 0 && <rect data-cashflow-bar="inflow" x={0} y={zeroY - hA} width={10} height={hA} fill={CHART_COLORS.inflowBar} rx={2} />}
                  {cv > 0 && <rect data-cashflow-bar="cost" x={0} y={zeroY} width={10} height={hB} fill={CHART_COLORS.costBar} rx={2} />}
                </svg>
                <span data-testid="bar-year-label" {...(!showLabel(k) ? { "data-thinned": "true" } : {})} className="bar-year-label">{showLabel(k) ? d.label : "\u00a0"}</span>
                <span data-testid="cashflow-value-below" className="bar-value-label cashflow-value-below">{cv > 0 && showLabel(k) && belowLabel !== undefined ? belowLabel : "\u00a0"}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// v0.6.23 S9: the yearly detail matrix on the deck slide — the shaded matrix form of the controller's
// candidate, adopted: the lines as rows, the years as columns, the cell shade carrying the amount
// (the stage accent at a fraction of the row's max), the em-dash zero convention, the line totals and
// the per-year totals. Composed once in the deck model; nothing is recomputed here. v0.6.24 Task H:
// every year column renders (the thinning retired); a long span segments into two bands.
export function GridMatrix(props: { grid: DeckGrid }) {
  const { grid } = props;
  const n = grid.years.length;
  const shade = (a: number) => `rgba(56, 189, 248, ${(a <= 0 ? 0 : 0.08 + 0.55 * (a / grid.maxAmount)).toFixed(3)})`;
  // v0.6.24 Task H (W36, the user's ruled direction): EVERY year column renders — the ceil(n/12)
  // column thinning is retired. When the columns overflow the usable width (more years than the
  // established cadence ceiling of 12), the matrix segments into two bands, the first half on top and
  // the second half below, each band carrying its own header and its own totals row (the user's stated
  // form, using the empty space; no skipping anywhere).
  const mid = Math.ceil(n / 2);
  const bands: [number, number][] = n > 12 ? [[0, mid], [mid, n]] : [[0, n]];
  const renderBand = (from: number, to: number, bi: number) => (
    <table data-grid-band={bi} data-band-from={from} data-band-to={to}>
      <thead>
        <tr>
          <th className="grid-name-col sticky-col">Line</th>
          {grid.years.slice(from, to).map((y, j) => (
            <th key={from + j} className="table-value-cell">{y}</th>
          ))}
          <th className="table-value-cell">Total</th>
        </tr>
      </thead>
      <tbody>
        {grid.rows.map((r) => (
          <tr key={`${r.kind}-${r.id}`} data-grid-row={`${r.kind}:${r.id}`}>
            <td className="grid-name-col sticky-col">{r.name}</td>
            {r.amounts.slice(from, to).map((a, j) => (
              <td key={from + j} className="table-value-cell" style={{ background: shade(a) }}>
                {a === 0 ? "\u2014" : r.values[from + j]}
              </td>
            ))}
            <td className="table-value-cell">{r.total}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr data-grid-totals="true">
          <td className="grid-name-col sticky-col">Total</td>
          {grid.yearTotals.slice(from, to).map((t, j) => (
            <td key={from + j} className="table-value-cell">{t}</td>
          ))}
          <td className="table-value-cell">{grid.grandTotal}</td>
        </tr>
      </tfoot>
    </table>
  );
  return (
    <div data-testid="deck-grid" className="chart-block deck-grid">
      <p data-testid="chart-kicker" className="chart-kicker deck-grid-kicker">{grid.kicker}</p>
      <div className="grid-scroll deck-grid-scroll">
        {bands.map(([from, to], bi) => renderBand(from, to, bi))}
      </div>
    </div>
  );
}
