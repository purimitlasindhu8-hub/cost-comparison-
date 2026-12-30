import { Pencil, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { CalculatedQuote } from '../types';
import { formatINR, formatQty, singularizeUnit } from '../utils/format';

interface ComparisonTableProps {
  quotes: CalculatedQuote[];
  unit: string;
  onEdit: (quoteId: string) => void;
  onDelete: (quoteId: string) => void;
}

function ChargeCell({ value }: { value: number | null }) {
  if (value === null) {
    return (
      <span className="text-xs font-medium text-[#B45309] whitespace-nowrap">
        Not confirmed
      </span>
    );
  }
  if (value === 0) {
    return (
      <span className="font-mono tabular-nums text-[#374151] whitespace-nowrap">
        {formatINR(0)}{' '}
        <span className="font-sans text-xs text-[#15803D]">(Free)</span>
      </span>
    );
  }
  return (
    <span className="font-mono tabular-nums text-[#111827] whitespace-nowrap">
      {formatINR(value)}
    </span>
  );
}

export function ComparisonTable({
  quotes,
  unit,
  onEdit,
  onDelete,
}: ComparisonTableProps) {
  if (quotes.length === 0) return null;

  const unitLabel = unit.trim() || 'units';

  return (
    <section
      aria-label="Supplier quotations sorted by total cost"
      className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden"
    >
      <div className="px-5 sm:px-6 py-4 border-b border-[#E5E7EB] flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-[#111827]">
          Supplier quotations
        </h3>
        <p className="text-xs text-[#6B7280]">
          Sorted lowest to highest total cost · {quotes.length}{' '}
          {quotes.length === 1 ? 'quote' : 'quotes'}
        </p>
      </div>

      {/* Desktop Ledger Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-medium text-[#6B7280]">
              <th scope="col" className="py-3 pl-6 pr-3 text-left w-10">#</th>
              <th scope="col" className="py-3 px-3 text-left">Supplier</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Pack size</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Packs needed</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Excess</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Price / pack</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Delivery</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Tax</th>
              <th scope="col" className="py-3 px-3 text-right whitespace-nowrap">Total cost</th>
              <th scope="col" className="py-3 pl-3 pr-6 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {quotes.map((q) => {
              const rowBg = q.isRecommended
                ? 'bg-[#F0FDF4]/60 hover:bg-[#F0FDF4]'
                : q.couldBeatRecommended
                  ? 'bg-[#FFFBEB]/60 hover:bg-[#FFFBEB]'
                  : 'hover:bg-[#F9FAFB]';

              return (
                <tr key={q.id} className={`transition-colors ${rowBg}`}>
                  <td className="py-4 pl-6 pr-3 font-mono tabular-nums text-[#6B7280] align-top">
                    {q.rank}
                  </td>

                  <td className="py-4 px-3 align-top">
                    <div className="font-semibold text-[#111827] leading-snug">
                      {q.supplierName}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      {q.isRecommended && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Recommended
                        </span>
                      )}
                      {q.couldBeatRecommended && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Could be cheaper
                        </span>
                      )}
                      {!q.isRecommended && !q.couldBeatRecommended && !q.isFullyConfirmed && (
                        <span className="text-[#B45309] font-medium">
                          Needs confirmation
                        </span>
                      )}
                      <span className="text-[#6B7280] tabular-nums">
                        {formatINR(q.listUnitPrice)}/{singularizeUnit(unitLabel)} list
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-3 text-right font-mono tabular-nums text-[#374151] align-top whitespace-nowrap">
                    {formatQty(q.packSize)}{' '}
                    <span className="font-sans text-xs text-[#6B7280]">{unitLabel}</span>
                  </td>

                  <td className="py-4 px-3 text-right align-top whitespace-nowrap">
                    <div className="font-mono font-medium tabular-nums text-[#111827]">
                      {q.packsNeeded}
                    </div>
                    {q.minOrderApplied ? (
                      <div className="text-[11px] text-[#B45309] mt-0.5">
                        Min order {q.minOrderPacks}
                      </div>
                    ) : q.minOrderPacks > 1 ? (
                      <div className="text-[11px] text-[#6B7280] mt-0.5">
                        Min {q.minOrderPacks}
                      </div>
                    ) : null}
                  </td>

                  <td className="py-4 px-3 text-right font-mono tabular-nums align-top whitespace-nowrap">
                    <span className={q.excessUnits > 0 ? 'text-[#374151]' : 'text-[#6B7280]'}>
                      {formatQty(q.excessUnits)}
                    </span>{' '}
                    <span className="font-sans text-xs text-[#6B7280]">{unitLabel}</span>
                  </td>

                  <td className="py-4 px-3 text-right font-mono tabular-nums text-[#111827] align-top whitespace-nowrap">
                    {formatINR(q.pricePerPack)}
                  </td>

                  <td className="py-4 px-3 text-right align-top">
                    <ChargeCell value={q.deliveryCharge} />
                  </td>

                  <td className="py-4 px-3 text-right align-top">
                    <ChargeCell value={q.taxAmount} />
                  </td>

                  <td className="py-4 px-3 text-right align-top whitespace-nowrap">
                    {q.totalCost !== null ? (
                      <div className="font-mono font-semibold tabular-nums text-[#111827]">
                        {formatINR(q.totalCost)}
                      </div>
                    ) : (
                      <div>
                        <div className="text-xs font-semibold text-[#B45309]">
                          Not confirmed
                        </div>
                        <div className="text-[11px] text-[#6B7280] tabular-nums mt-0.5">
                          Known {formatINR(q.knownCost)}+
                        </div>
                      </div>
                    )}
                  </td>

                  <td className="py-4 pl-3 pr-6 text-right align-top whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(q.id)}
                        aria-label={`Edit ${q.supplierName}`}
                        className="p-2 text-[#4B5563] hover:text-[#0F4C5C] hover:bg-[#E5E7EB]/60 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(q.id)}
                        aria-label={`Delete ${q.supplierName}`}
                        className="p-2 text-[#4B5563] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/70 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Quotation List */}
      <div className="md:hidden divide-y divide-[#E5E7EB]">
        {quotes.map((q) => {
          const cardBg = q.isRecommended
            ? 'bg-[#F0FDF4]/60'
            : q.couldBeatRecommended
              ? 'bg-[#FFFBEB]/60'
              : 'bg-white';

          return (
            <article key={q.id} className={`p-4 space-y-3 ${cardBg}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                    <span className="font-mono tabular-nums">#{q.rank}</span>
                    {q.isRecommended && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Recommended
                      </span>
                    )}
                    {q.couldBeatRecommended && (
                      <span className="inline-flex items-center gap-1 font-medium text-[#B45309]">
                        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        Could be cheaper
                      </span>
                    )}
                  </div>
                  <h4 className="font-semibold text-[#111827] mt-0.5 truncate">
                    {q.supplierName}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  {q.totalCost !== null ? (
                    <div className="font-mono font-semibold text-base tabular-nums text-[#111827]">
                      {formatINR(q.totalCost)}
                    </div>
                  ) : (
                    <div>
                      <div className="text-xs font-semibold text-[#B45309]">
                        Not confirmed
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-[#6B7280]">
                        Known {formatINR(q.knownCost)}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs pt-2 border-t border-[#E5E7EB]/80">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">Pack size</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {formatQty(q.packSize)} {unitLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">Packs needed</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {q.packsNeeded}
                    {q.minOrderApplied ? ` (min ${q.minOrderPacks})` : ''}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">Price / pack</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {formatINR(q.pricePerPack)}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">Excess</dt>
                  <dd className="font-mono tabular-nums text-[#111827]">
                    {formatQty(q.excessUnits)} {unitLabel}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">Delivery</dt>
                  <dd><ChargeCell value={q.deliveryCharge} /></dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#6B7280]">Tax</dt>
                  <dd><ChargeCell value={q.taxAmount} /></dd>
                </div>
              </dl>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onEdit(q.id)}
                  aria-label={`Edit ${q.supplierName}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] border border-[#D1D5DB] bg-white rounded-lg hover:bg-[#F3F4F6] transition-colors cursor-pointer min-h-[40px]"
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(q.id)}
                  aria-label={`Delete ${q.supplierName}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#B91C1C] border border-[#FECACA] bg-white rounded-lg hover:bg-[#FEF2F2] transition-colors cursor-pointer min-h-[40px]"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
