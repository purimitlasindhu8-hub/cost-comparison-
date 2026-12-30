import type { CalculatedQuote } from '../types';
import { formatINR } from '../utils/format';

interface CostBreakdownChartProps {
  quotes: CalculatedQuote[];
}

export function CostBreakdownChart({ quotes }: CostBreakdownChartProps) {
  if (quotes.length === 0) return null;

  const maxCost = Math.max(
    1,
    ...quotes.map((q) => Math.max(q.totalCost ?? q.knownCost, q.baseCost)),
  );

  return (
    <section
      aria-label="Total cost breakdown by supplier"
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-6 transition-colors"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            Where the money goes
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Packs cost plus delivery and tax for each supplier
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--chart-packs)]" aria-hidden="true" />
            Packs
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--chart-tax)]" aria-hidden="true" />
            Tax
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[var(--chart-delivery)]" aria-hidden="true" />
            Delivery
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs border border-dashed border-[var(--chart-unconfirmed-border)] bg-[var(--chart-unconfirmed-bg)]"
              aria-hidden="true"
            />
            Not confirmed
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {quotes.map((q) => {
          const basePct = (q.baseCost / maxCost) * 100;
          const taxPct = ((q.taxAmount ?? 0) / maxCost) * 100;
          const delPct = ((q.deliveryCharge ?? 0) / maxCost) * 100;
          const knownTotalPct = basePct + taxPct + delPct;
          const unknownSpacePct = q.isFullyConfirmed
            ? 0
            : Math.min(18, Math.max(8, 100 - knownTotalPct));

          return (
            <div key={q.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {q.supplierName}
                  </span>
                  {q.isRecommended && (
                    <span className="text-xs font-medium text-[var(--success-text)] shrink-0">
                      Recommended
                    </span>
                  )}
                </div>
                <div className="text-right shrink-0">
                  {q.totalCost !== null ? (
                    <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                      {formatINR(q.totalCost)}
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[var(--warning-text)]">
                      Not confirmed (known {formatINR(q.knownCost)}+)
                    </span>
                  )}
                </div>
              </div>

              <div className="h-3.5 w-full bg-[var(--bg-subtle)] rounded-md overflow-hidden flex">
                {q.baseCost > 0 && (
                  <div
                    className="h-full bg-[var(--chart-packs)] transition-all duration-200"
                    style={{ width: `${basePct}%` }}
                    title={`Packs: ${formatINR(q.baseCost)}`}
                  />
                )}
                {(q.taxAmount ?? 0) > 0 && (
                  <div
                    className="h-full bg-[var(--chart-tax)] transition-all duration-200"
                    style={{ width: `${taxPct}%` }}
                    title={`Tax: ${formatINR(q.taxAmount ?? 0)}`}
                  />
                )}
                {(q.deliveryCharge ?? 0) > 0 && (
                  <div
                    className="h-full bg-[var(--chart-delivery)] transition-all duration-200"
                    style={{ width: `${delPct}%` }}
                    title={`Delivery: ${formatINR(q.deliveryCharge ?? 0)}`}
                  />
                )}
                {!q.isFullyConfirmed && (
                  <div
                    className="h-full bg-[var(--chart-unconfirmed-bg)] border border-dashed border-[var(--chart-unconfirmed-border)] rounded-r-md"
                    style={{ width: `${unknownSpacePct}%` }}
                    title="Missing delivery or tax charge"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
