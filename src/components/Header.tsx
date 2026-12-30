import { useEffect, useRef, useState } from 'react';
import { Check, Contrast, LogIn, LogOut, Moon, Sun } from 'lucide-react';
import type { User } from 'firebase/auth';

export type ActiveView = 'compare' | 'history';
export type ThemeMode = 'light' | 'dark' | 'black';

const THEME_OPTIONS: { id: ThemeMode; label: string; description: string }[] = [
  { id: 'light', label: 'Light', description: 'Crisp alabaster paper' },
  { id: 'dark', label: 'Dark', description: 'Soft graphite slate' },
  { id: 'black', label: 'Black', description: 'True black contrast' },
];

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === 'light') return <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />;
  if (mode === 'dark') return <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />;
  return <Contrast className="w-4 h-4 shrink-0" aria-hidden="true" />;
}

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  historyCount: number;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isSigningIn: boolean;
  theme: ThemeMode;
  onSelectTheme: (theme: ThemeMode) => void;
}

export function Header({
  activeView,
  onChangeView,
  historyCount,
  user,
  authReady,
  onSignIn,
  onSignOut,
  isSigningIn,
  theme,
  onSelectTheme,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const activeLabel = THEME_OPTIONS.find((opt) => opt.id === theme)?.label ?? 'Light';

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-header)] backdrop-blur border-b border-[var(--border-subtle)] transition-colors">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#compare"
          onClick={(e) => {
            e.preventDefault();
            onChangeView('compare');
          }}
          className="text-[14px] sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] rounded"
        >
          True Cost Compare
        </a>

        {/* Zone 2: Clean single-line text navigation */}
        <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-8">
          <button
            type="button"
            onClick={() => onChangeView('compare')}
            aria-current={activeView === 'compare' ? 'page' : undefined}
            className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] rounded ${
              activeView === 'compare'
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Compare
            {activeView === 'compare' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--accent-text)]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeView('history')}
            aria-current={activeView === 'history' ? 'page' : undefined}
            className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] rounded ${
              activeView === 'history'
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            History
            {historyCount > 0 && (
              <span className="hidden sm:inline"> ({historyCount})</span>
            )}
            {activeView === 'history' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--accent-text)]"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Theme selector & primary account action */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`Change theme (current: ${activeLabel})`}
              title={`Theme: ${activeLabel}`}
              className="inline-flex items-center justify-center gap-1.5 min-w-[36px] h-9 sm:h-10 px-2 sm:px-3 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-strong)] bg-[var(--bg-surface)] rounded-lg hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
            >
              <ThemeIcon mode={theme} />
              <span className="hidden sm:inline">{activeLabel}</span>
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="Choose theme"
                className="absolute right-0 mt-2 w-56 bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl shadow-lg p-1.5 z-50"
              >
                {THEME_OPTIONS.map((opt) => {
                  const selected = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      onClick={() => {
                        onSelectTheme(opt.id);
                        setMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left rounded-lg transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <ThemeIcon mode={opt.id} />
                        <div className="min-w-0">
                          <div className="text-sm font-medium leading-tight">{opt.label}</div>
                          <div className="text-[11px] text-[var(--text-muted)] leading-tight mt-0.5 whitespace-nowrap">
                            {opt.description}
                          </div>
                        </div>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!authReady ? (
            <div
              className="w-9 sm:w-20 h-9 sm:h-10 rounded-lg bg-[var(--bg-subtle)] animate-pulse"
              aria-hidden="true"
            />
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email ?? user.displayName ?? 'user'}`}
              aria-label={`Sign out (${user.displayName ?? user.email ?? 'account'})`}
              className="inline-flex items-center justify-center gap-2 min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] px-2 sm:px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-strong)] bg-[var(--bg-surface)] rounded-lg hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline max-w-[120px] truncate">
                {user.displayName?.split(' ')[0] || 'Sign out'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              aria-label={isSigningIn ? 'Signing in' : 'Sign in'}
              className="inline-flex items-center justify-center gap-2 min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] px-2 sm:px-3.5 py-2 text-sm font-medium text-[var(--accent-text)] border border-[var(--accent-border)] bg-[var(--accent-soft)] rounded-lg hover:bg-[var(--accent-soft-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{isSigningIn ? 'Signing in...' : 'Sign in'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
