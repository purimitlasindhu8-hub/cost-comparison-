import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CloudUpload,
  Search,
  Trash2,
} from 'lucide-react';
import type { ComparisonSummary } from '../types';
import type { SamplePreset } from '../data/seedData';
import { formatDate, formatINR, formatQty } from '../utils/format';

interface HistoryViewProps {
  summaries: ComparisonSummary[];
  isLoading: boolean;
  isSignedIn: boolean;
  samplePresets: SamplePreset[];
  onOpenComparison: (summary: ComparisonSummary) => void;
  onDeleteComparison: (summary: ComparisonSummary) => void;
  onOpenPreset: (preset: SamplePreset) => void;
  onSyncLocalToCloud: () => void;
  onStartNew: () => void;
  isSyncing: boolean;
}

export function HistoryView({
  summaries,
  isLoading,
  isSignedIn,
  samplePresets,
  onOpenComparison,
  onDeleteComparison,
  onOpenPreset,
  onSyncLocalToCloud,
  onStartNew,
  isSyncing,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const localCount = useMemo(
    () => summaries.filter((s) => s.source === 'local').length,
    [summaries],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return summaries;
    return summaries.filter(
      (s) =>
        s.itemName.toLowerCase().includes(q) ||
        (s.recommendedSupplier ?? '').toLowerCase().includes(q),
    );
  }, [summaries, searchQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            Past comparisons
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            {isSignedIn
              ? 'Saved comparisons are backed up to your Google account.'
              : 'Saved on this device. Sign in with Google to sync across your team.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isSignedIn && localCount > 0 && (
            <button
              type="button"
              onClick={onSyncLocalToCloud}
              disabled={isSyncing}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[var(--accent-text)] border border-[var(--accent-border)] bg-[var(--bg-surface)] rounded-lg hover:bg-[var(--accent-soft)] transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <CloudUpload className="w-4 h-4" aria-hidden="true" />
              {isSyncing ? 'Syncing...' : `Sync ${localCount} to cloud`}
            </button>
          )}
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[var(--accent-ink)] bg-[var(--accent)] rounded-lg hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            New comparison
          </button>
        </div>
      </div>

      {summaries.length > 0 && (
        <div className="relative max-w-md">
          <Search
            className="w-4 h-4 text-[var(--text-placeholder)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="history-search" className="sr-only">
            Search saved comparisons
          </label>
          <input
            id="history-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by item or supplier..."
            className="w-full h-11 pl-10 pr-4 text-sm bg-[var(--bg-input)] border border-[var(--border-strong)] rounded-lg text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)] focus:border-[var(--accent-text)] transition-colors"
          />
        </div>
      )}

      {isLoading ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="p-5 flex items-center justify-between gap-4 animate-pulse">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-56 bg-[var(--border-subtle)] rounded" />
                <div className="h-3 w-80 max-w-full bg-[var(--bg-subtle)] rounded" />
              </div>
              <div className="h-6 w-24 bg-[var(--border-subtle)] rounded" />
            </div>
          ))}
        </div>
      ) : summaries.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-10 text-center">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            No saved comparisons yet
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1.5 max-w-md mx-auto">
            After adding supplier quotations on the Compare screen, click Save comparison to keep a record here.
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--accent-ink)] bg-[var(--accent)] rounded-lg hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            Start a comparison
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-8 text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            No saved comparisons match &ldquo;{searchQuery}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)] overflow-hidden">
          {filtered.map((item) => (
            <article
              key={`${item.source}_${item.id}`}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-hover)] transition-colors"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {item.itemName || 'Untitled item'}
                  </h2>
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    {formatQty(item.requiredQty)} {item.unit}
                    <span aria-hidden="true"> · </span>
                    {item.supplierCount}{' '}
                    {item.supplierCount === 1 ? 'supplier' : 'suppliers'}
                    <span aria-hidden="true"> · </span>
                    Saved {formatDate(item.updatedAt)}
                    <span aria-hidden="true"> · </span>
                    {item.source === 'cloud' ? 'Cloud' : 'This device'}
                  </span>
                </div>

                <p className="text-sm text-[var(--text-secondary)] leading-snug max-w-2xl">
                  {item.recommendationSentence}
                </p>

                {item.hasWarning && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--warning-text)]">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Contains unconfirmed delivery or tax charges
                  </p>
                )}
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                <div className="text-left sm:text-right">
                  {item.recommendedTotal !== null && item.recommendedSupplier ? (
                    <>
                      <p className="text-xs text-[var(--success-text)] font-medium">
                        {item.recommendedSupplier}
                      </p>
                      <p className="font-sans font-bold text-lg tabular-nums text-[var(--text-primary)]">
                        {formatINR(item.recommendedTotal)}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-medium text-[var(--warning-text)]">
                      Not confirmed
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenComparison(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] border border-[var(--accent-border)] bg-[var(--bg-surface)] rounded-lg hover:bg-[var(--accent-soft)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Open
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteComparison(item)}
                    aria-label={`Delete saved comparison ${item.itemName}`}
                    className="p-2 text-[var(--text-muted)] hover:text-[var(--danger-text)] hover:bg-[var(--danger-bg)] rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {samplePresets.length > 0 && (
        <section aria-label="Related item templates" className="pt-4 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Ready-made item comparisons
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Open any related item below to inspect or edit its supplier quotations.
            </p>
          </div>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl divide-y divide-[var(--border-subtle)] overflow-hidden">
            {samplePresets.map((preset) => (
              <div
                key={preset.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--bg-hover)] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">{preset.itemName}</p>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                    {formatQty(preset.requiredQty)} {preset.unit}
                    <span aria-hidden="true"> · </span>
                    {preset.quotes.length} supplier quotations
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenPreset(preset)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--accent-text)] border border-[var(--accent-border)] bg-[var(--bg-surface)] rounded-lg hover:bg-[var(--accent-soft)] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center"
                >
                  Open
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
