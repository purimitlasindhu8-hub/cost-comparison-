import { AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import type { ComparisonAnalysis } from '../types';
import { formatINR, formatQty, singularizeUnit } from '../utils/format';

interface RecommendationBannerProps {
  analysis: ComparisonAnalysis;
  unit: string;
  onAddQuote: () => void;
  onEditQuote: (quoteId: string) => void;
}

export function RecommendationBanner({
  analysis,
  unit,
  onAddQuote,
  onEditQuote,
}: RecommendationBannerProps) {
  const unitLabel = unit.trim() || 'units';

  if (analysis.rankedQuotes.length === 0) {
    return (
      <section
        aria-label="Recommendation"
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
      >
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)] mb-1">Recommendation</p>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            No supplier quotations yet
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {analysis.recommendationSentence}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddQuote}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--accent-ink)] bg-[var(--accent)] rounded-lg hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Add Quotation
        </button>
      </section>
    );
  }

  const { recommended, warningMessage, potentiallyCheaperUnconfirmed, unconfirmedQuotes } =
    analysis;

  return (
    <div className="space-y-3">
      {recommended && recommended.totalCost !== null ? (
        <section
          aria-label="Recommended supplier"
          className="bg-[var(--success-bg)] border border-[var(--success-border)] rounded-xl p-5 sm:p-6 transition-colors"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--success-text)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Recommended supplier</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                {recommended.supplierName}
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                {analysis.recommendationSentence}
              </p>
              <p className="text-xs text-[var(--text-muted)] pt-0.5 tabular-nums">
                {recommended.packsNeeded} {recommended.packsNeeded === 1 ? 'pack' : 'packs'}
                <span aria-hidden="true"> · </span>
                {formatQty(recommended.totalUnitsBought)} {unitLabel} received
                <span aria-hidden="true"> · </span>
                {recommended.excessUnits === 0
                  ? 'No excess units'
                  : `${formatQty(recommended.excessUnits)} excess ${unitLabel}`}
                {recommended.effectiveUnitCost !== null && (
                  <>
                    <span aria-hidden="true"> · </span>
                    {formatINR(recommended.effectiveUnitCost)} per required {singularizeUnit(unitLabel)}
                  </>
                )}
              </p>
            </div>

            <div className="md:text-right shrink-0">
              <p className="text-xs font-medium text-[var(--success-text)] mb-0.5">
                Confirmed total cost
              </p>
              <p className="text-3xl sm:text-[34px] font-bold font-sans tabular-nums text-[var(--text-primary)] tracking-tight leading-none">
                {formatINR(recommended.totalCost)}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label="Recommendation paused"
          className="bg-[var(--warning-bg)] border border-[var(--warning-border)] rounded-xl p-5 sm:p-6 transition-colors"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--warning-text)]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Waiting for confirmed costs</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                No supplier recommended yet
              </h2>
              <p className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-relaxed">
                {analysis.recommendationSentence}
              </p>
            </div>
            {unconfirmedQuotes[0] && (
              <button
                type="button"
                onClick={() => onEditQuote(unconfirmedQuotes[0].id)}
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-[var(--warning-text)] bg-[var(--bg-surface)] border border-[var(--warning-btn-border)] rounded-lg hover:bg-[var(--warning-btn-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Confirm {unconfirmedQuotes[0].supplierName}
              </button>
            )}
          </div>
        </section>
      )}

      {recommended && warningMessage && potentiallyCheaperUnconfirmed.length > 0 && (
        <div
          role="alert"
          className="bg-[var(--warning-bg)] border border-[var(--warning-border)] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
        >
          <div className="flex items-start gap-2.5 text-sm text-[var(--warning-body)]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--warning-icon)]" aria-hidden="true" />
            <span>
              <strong className="font-semibold text-[var(--warning-text)]">Check before ordering: </strong>
              {warningMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onEditQuote(potentiallyCheaperUnconfirmed[0].id)}
            className="text-sm font-medium text-[var(--warning-text)] underline underline-offset-2 hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Update quote
          </button>
        </div>
      )}
    </div>
  );
}
