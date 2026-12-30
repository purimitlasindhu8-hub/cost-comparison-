import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Bookmark, FilePlus2, Plus, CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  auth,
  getAuthErrorMessage,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  buildComparisonSummary,
  deleteCloudComparison,
  deleteLocalComparison,
  listCloudComparisons,
  loadCloudComparison,
  loadLocalComparisons,
  saveCloudComparison,
  saveLocalComparison,
} from './services/comparisonStore';
import { SAMPLE_COMPARISONS, type SamplePreset } from './data/seedData';
import type {
  ComparisonRecord,
  ComparisonSummary,
  SupplierQuoteInput,
} from './types';
import { analyzeComparison } from './utils/costCalc';
import { generateId } from './utils/format';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type ActiveView, type ThemeMode } from './components/Header';
import { ItemRequirementsBar } from './components/ItemRequirementsBar';
import { RecommendationBanner } from './components/RecommendationBanner';
import { QuotationModal } from './components/QuotationModal';
import { ComparisonTable } from './components/ComparisonTable';
import { CostBreakdownChart } from './components/CostBreakdownChart';
import { HistoryView } from './components/HistoryView';

const THEME_STORAGE_KEY = 'true_cost_compare_theme_v2';

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'black' || saved === 'light') return saved;
    return 'light';
  } catch {
    return 'light';
  }
}

interface NoticeState {
  tone: 'success' | 'error';
  message: string;
}

function TrueCostCompareApp() {
  const [activeView, setActiveView] = useState<ActiveView>('compare');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('black', theme === 'black');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleSelectTheme = useCallback((nextTheme: ThemeMode) => {
    setTheme(nextTheme);
  }, []);

  // Active comparison draft state
  const [comparisonId, setComparisonId] = useState<string>(() => SAMPLE_COMPARISONS[0].id);
  const [itemName, setItemName] = useState<string>(SAMPLE_COMPARISONS[0].itemName);
  const [requiredQtyText, setRequiredQtyText] = useState<string>(
    String(SAMPLE_COMPARISONS[0].requiredQty),
  );
  const [unit, setUnit] = useState<string>(SAMPLE_COMPARISONS[0].unit);
  const [quotes, setQuotes] = useState<SupplierQuoteInput[]>(SAMPLE_COMPARISONS[0].quotes);
  const [createdAt, setCreatedAt] = useState<string>(SAMPLE_COMPARISONS[0].createdAt);
  const [activeSource, setActiveSource] = useState<'local' | 'cloud'>('local');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Quotation modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);

  // Auth & persistence state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [localHistory, setLocalHistory] = useState<ComparisonRecord[]>(() =>
    loadLocalComparisons(),
  );
  const [cloudSummaries, setCloudSummaries] = useState<ComparisonSummary[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const showNotice = useCallback((tone: 'success' | 'error', message: string) => {
    setNotice({ tone, message });
  }, []);

  useEffect(() => {
    if (!notice || notice.tone === 'error') return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Startup connection check & Auth state listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load cloud history once authenticated
  const refreshCloudHistory = useCallback(async (uid: string) => {
    setIsLoadingHistory(true);
    try {
      const items = await listCloudComparisons(uid);
      setCloudSummaries(items);
    } catch {
      showNotice('error', 'Could not load saved comparisons from your account.');
    } finally {
      setIsLoadingHistory(false);
    }
  }, [showNotice]);

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void refreshCloudHistory(user.uid);
    } else {
      setCloudSummaries([]);
    }
  }, [authReady, user, refreshCloudHistory]);

  const parsedQty = Number(requiredQtyText.trim());
  const qtyError =
    requiredQtyText.trim() === '' || !Number.isFinite(parsedQty) || parsedQty <= 0
      ? 'Enter a quantity greater than 0.'
      : parsedQty > 10000000
        ? 'Quantity is too large.'
        : null;
  const effectiveQty = qtyError ? 0 : parsedQty;

  const analysis = useMemo(
    () => analyzeComparison(quotes, effectiveQty, unit),
    [quotes, effectiveQty, unit],
  );

  const combinedHistory = useMemo<ComparisonSummary[]>(() => {
    const localSummaries = localHistory.map(buildComparisonSummary);
    const cloudIds = new Set(cloudSummaries.map((c) => c.id));
    const uniqueLocal = localSummaries.filter((l) => !cloudIds.has(l.id));
    return [...cloudSummaries, ...uniqueLocal].sort((a, b) =>
      a.updatedAt < b.updatedAt ? 1 : -1,
    );
  }, [cloudSummaries, localHistory]);

  const editingQuote = useMemo(
    () => (editingQuoteId ? quotes.find((q) => q.id === editingQuoteId) ?? null : null),
    [editingQuoteId, quotes],
  );

  const handleOpenAddModal = () => {
    setEditingQuoteId(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (quoteId: string) => {
    setEditingQuoteId(quoteId);
    setModalOpen(true);
  };

  const handleSaveQuote = (
    quoteData: Omit<SupplierQuoteInput, 'id'>,
    existingId?: string,
  ) => {
    if (existingId) {
      setQuotes((prev) =>
        prev.map((q) => (q.id === existingId ? { ...quoteData, id: existingId } : q)),
      );
      showNotice('success', `Updated quote from ${quoteData.supplierName}.`);
    } else {
      setQuotes((prev) => [...prev, { ...quoteData, id: generateId('q') }]);
      showNotice('success', `Added quote from ${quoteData.supplierName}.`);
    }
    setHasUnsavedChanges(true);
  };

  const handleDeleteQuote = (quoteId: string) => {
    const target = quotes.find((q) => q.id === quoteId);
    setQuotes((prev) => prev.filter((q) => q.id !== quoteId));
    setHasUnsavedChanges(true);
    if (target) {
      showNotice('success', `Removed ${target.supplierName}.`);
    }
  };

  const handleSelectSampleItem = (preset: SamplePreset) => {
    setComparisonId(preset.id);
    setItemName(preset.itemName);
    setRequiredQtyText(String(preset.requiredQty));
    setUnit(preset.unit);
    setQuotes(preset.quotes);
    setCreatedAt(preset.createdAt);
    setActiveSource('local');
    setHasUnsavedChanges(false);
    setActiveView('compare');
  };

  const handleNewComparison = () => {
    setComparisonId(generateId('cmp'));
    setItemName('');
    setRequiredQtyText('100');
    setUnit('pcs');
    setQuotes([]);
    setCreatedAt(new Date().toISOString());
    setActiveSource(user ? 'cloud' : 'local');
    setHasUnsavedChanges(false);
    setActiveView('compare');
  };

  const handleSaveComparison = async () => {
    const cleanItem = itemName.trim();
    if (!cleanItem) {
      showNotice('error', 'Enter an item name before saving this comparison.');
      document.getElementById('item-name-input')?.focus();
      return;
    }
    if (qtyError) {
      showNotice('error', qtyError);
      document.getElementById('required-qty-input')?.focus();
      return;
    }

    const record: ComparisonRecord = {
      id: comparisonId,
      itemName: cleanItem,
      requiredQty: effectiveQty,
      unit: unit.trim() || 'units',
      quotes,
      createdAt,
      updatedAt: new Date().toISOString(),
      source: user ? 'cloud' : 'local',
    };

    setIsSaving(true);
    try {
      if (user) {
        const savedSummary = await saveCloudComparison(user.uid, record);
        setCloudSummaries((prev) => [
          savedSummary,
          ...prev.filter((item) => item.id !== savedSummary.id),
        ]);
        // Keep local copy clean if previously local-only
        setLocalHistory(deleteLocalComparison(record.id));
        setActiveSource('cloud');
        setHasUnsavedChanges(false);
        showNotice('success', `Saved "${cleanItem}" to your account.`);
      } else {
        const nextLocal = saveLocalComparison(record);
        setLocalHistory(nextLocal);
        setActiveSource('local');
        setHasUnsavedChanges(false);
        showNotice(
          'success',
          `Saved "${cleanItem}" on this device. Sign in to sync with your team.`,
        );
      }
    } catch {
      showNotice('error', 'Could not save this comparison. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenComparison = async (summary: ComparisonSummary) => {
    if (summary.source === 'cloud' && user) {
      setIsLoadingHistory(true);
      try {
        const full = await loadCloudComparison(user.uid, summary.id);
        if (!full) {
          showNotice('error', 'This saved comparison could not be found.');
          return;
        }
        setComparisonId(full.id);
        setItemName(full.itemName);
        setRequiredQtyText(String(full.requiredQty));
        setUnit(full.unit);
        setQuotes(full.quotes);
        setCreatedAt(full.createdAt);
        setActiveSource('cloud');
        setHasUnsavedChanges(false);
        setActiveView('compare');
      } catch {
        showNotice('error', 'Failed to open saved comparison.');
      } finally {
        setIsLoadingHistory(false);
      }
      return;
    }

    const found = localHistory.find((item) => item.id === summary.id);
    if (!found) {
      showNotice('error', 'This saved comparison could not be found.');
      return;
    }
    setComparisonId(found.id);
    setItemName(found.itemName);
    setRequiredQtyText(String(found.requiredQty));
    setUnit(found.unit);
    setQuotes(found.quotes);
    setCreatedAt(found.createdAt);
    setActiveSource('local');
    setHasUnsavedChanges(false);
    setActiveView('compare');
  };

  const handleDeleteComparison = async (summary: ComparisonSummary) => {
    try {
      if (summary.source === 'cloud' && user) {
        await deleteCloudComparison(user.uid, summary.id);
        setCloudSummaries((prev) => prev.filter((item) => item.id !== summary.id));
        showNotice('success', `Deleted "${summary.itemName}".`);
      } else {
        setLocalHistory(deleteLocalComparison(summary.id));
        showNotice('success', `Deleted "${summary.itemName}".`);
      }
    } catch {
      showNotice('error', 'Could not delete this comparison.');
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!user || localHistory.length === 0) return;
    setIsSyncing(true);
    try {
      const synced: ComparisonSummary[] = [];
      for (const localItem of localHistory) {
        const saved = await saveCloudComparison(user.uid, localItem);
        synced.push(saved);
        deleteLocalComparison(localItem.id);
      }
      setLocalHistory([]);
      setCloudSummaries((prev) => {
        const byId = new Map(prev.map((p) => [p.id, p]));
        for (const s of synced) byId.set(s.id, s);
        return Array.from(byId.values()).sort((a, b) =>
          a.updatedAt < b.updatedAt ? 1 : -1,
        );
      });
      showNotice('success', `Synced ${synced.length} comparison(s) to your account.`);
    } catch {
      showNotice('error', 'Could not sync all local comparisons.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      showNotice('success', 'Signed in. Past comparisons can now sync across devices.');
    } catch (error) {
      showNotice('error', getAuthErrorMessage(error));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      setActiveSource('local');
      showNotice('success', 'Signed out.');
    } catch {
      showNotice('error', 'Could not sign out right now.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        historyCount={combinedHistory.length}
        user={user}
        authReady={authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        isSigningIn={isSigningIn}
        theme={theme}
        onSelectTheme={handleSelectTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-6">
        {notice && (
          <div
            role={notice.tone === 'error' ? 'alert' : 'status'}
            aria-live={notice.tone === 'error' ? 'assertive' : 'polite'}
            className={`flex items-start justify-between gap-2.5 px-4 py-3 text-sm rounded-lg border ${
              notice.tone === 'success'
                ? 'bg-[var(--success-bg)] border-[var(--success-border)] text-[var(--success-text)]'
                : 'bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger-text)]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {notice.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span className="break-words">{notice.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss message"
              className="shrink-0 p-0.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {activeView === 'compare' ? (
          <>
            {/* Workspace Heading & Actions */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)] tracking-tight text-balance">
                  Find the cheapest total cost
                </h1>
                <p className="text-sm text-[var(--text-muted)] mt-1">
                  Compare packs needed, minimum orders, delivery, and tax in ₹ — not just unit price.
                  {hasUnsavedChanges && (
                    <span className="text-[var(--warning-text)] font-medium"> · Unsaved changes</span>
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleNewComparison}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-lg hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                  New
                </button>
                <button
                  type="button"
                  onClick={handleSaveComparison}
                  disabled={isSaving}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 text-sm font-medium text-[var(--accent-text)] bg-[var(--bg-surface)] border border-[var(--accent-border)] rounded-lg hover:bg-[var(--accent-soft)] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  {isSaving
                    ? 'Saving...'
                    : activeSource === 'cloud' && user
                      ? 'Save'
                      : 'Save comparison'}
                </button>
                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-sm font-medium text-[var(--accent-ink)] bg-[var(--accent)] rounded-lg hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add Quotation
                </button>
              </div>
            </div>

            {/* Related item quotation switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <span className="text-xs font-medium text-[var(--text-muted)] whitespace-nowrap shrink-0">
                Related items
              </span>
              <div
                role="group"
                aria-label="Compare related items"
                className="flex items-center gap-1 p-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-lg overflow-x-auto max-w-full"
              >
                {SAMPLE_COMPARISONS.map((preset) => {
                  const isActive = comparisonId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectSampleItem(preset)}
                      aria-pressed={isActive}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                          : 'text-[var(--text-muted)] border border-transparent hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {preset.shortLabel}{' '}
                      <span className="tabular-nums opacity-70">({preset.quotes.length})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <ItemRequirementsBar
              itemName={itemName}
              requiredQty={requiredQtyText}
              unit={unit}
              qtyError={qtyError}
              onItemNameChange={(val) => {
                setItemName(val);
                setHasUnsavedChanges(true);
              }}
              onRequiredQtyChange={(val) => {
                setRequiredQtyText(val);
                setHasUnsavedChanges(true);
              }}
              onUnitChange={(val) => {
                setUnit(val);
                setHasUnsavedChanges(true);
              }}
            />

            <RecommendationBanner
              analysis={analysis}
              unit={unit}
              onAddQuote={handleOpenAddModal}
              onEditQuote={handleOpenEditModal}
            />

            <ComparisonTable
              quotes={analysis.rankedQuotes}
              unit={unit}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteQuote}
            />

            <CostBreakdownChart quotes={analysis.rankedQuotes} />
          </>
        ) : (
          <HistoryView
            summaries={combinedHistory}
            isLoading={isLoadingHistory}
            isSignedIn={Boolean(user)}
            samplePresets={SAMPLE_COMPARISONS}
            onOpenComparison={handleOpenComparison}
            onDeleteComparison={handleDeleteComparison}
            onOpenPreset={handleSelectSampleItem}
            onSyncLocalToCloud={handleSyncLocalToCloud}
            onStartNew={handleNewComparison}
            isSyncing={isSyncing}
          />
        )}
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-auto transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>True Cost Compare · All amounts in Indian Rupees (₹)</span>
          <span>Blank delivery or tax is shown as &ldquo;Not confirmed&rdquo;, never zero.</span>
        </div>
      </footer>

      <QuotationModal
        open={modalOpen}
        editingQuote={editingQuote}
        requiredQty={effectiveQty}
        unit={unit}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveQuote}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TrueCostCompareApp />
    </ErrorBoundary>
  );
}
