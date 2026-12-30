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
        className="bg-white border border-[#E5E7EB] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <p className="text-xs font-medium text-[#6B7280] mb-1">Recommendation</p>
          <h2 className="text-lg font-semibold text-[#111827]">
            No supplier quotations yet
          </h2>
          <p className="text-sm text-[#4B5563] mt-1">
            {analysis.recommendationSentence}
          </p>
        </div>
        <button
          type="button"
          onClick={onAddQuote}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F4C5C] rounded-lg hover:bg-[#0B3B47] transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
          className="bg-[#F0FDF4] border border-[#BBF7D0] rounded-xl p-5 sm:p-6"
        >
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Recommended supplier</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] tracking-tight">
                {recommended.supplierName}
              </h2>
              <p className="text-sm sm:text-[15px] text-[#374151] leading-relaxed">
                {analysis.recommendationSentence}
              </p>
              <p className="text-xs text-[#4B5563] pt-0.5 tabular-nums">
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
              <p className="text-xs font-medium text-[#15803D] mb-0.5">
                Confirmed total cost
              </p>
              <p className="text-3xl sm:text-[34px] font-bold font-sans tabular-nums text-[#111827] tracking-tight leading-none">
                {formatINR(recommended.totalCost)}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section
          aria-label="Recommendation paused"
          className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#B45309]">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Waiting for confirmed costs</span>
              </div>
              <h2 className="text-xl font-bold text-[#111827]">
                No supplier recommended yet
              </h2>
              <p className="text-sm sm:text-[15px] text-[#374151] leading-relaxed">
                {analysis.recommendationSentence}
              </p>
            </div>
            {unconfirmedQuotes[0] && (
              <button
                type="button"
                onClick={() => onEditQuote(unconfirmedQuotes[0].id)}
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-[#92400E] bg-white border border-[#FCD34D] rounded-lg hover:bg-[#FEF3C7] transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
          className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-sm text-[#92400E]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" aria-hidden="true" />
            <span>
              <strong className="font-semibold">Check before ordering: </strong>
              {warningMessage}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onEditQuote(potentiallyCheaperUnconfirmed[0].id)}
            className="text-sm font-medium text-[#92400E] underline underline-offset-2 hover:text-[#78350F] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Update quote
          </button>
        </div>
      )}
    </div>
  );
}
