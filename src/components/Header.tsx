import { LogIn, LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';

export type ActiveView = 'compare' | 'history';

interface HeaderProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  historyCount: number;
  user: User | null;
  authReady: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  isSigningIn: boolean;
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
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#compare"
          onClick={(e) => {
            e.preventDefault();
            onChangeView('compare');
          }}
          className="text-[15px] sm:text-lg font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2 rounded"
        >
          True Cost Compare
        </a>

        {/* Zone 2: Clean single-line text navigation */}
        <nav aria-label="Main navigation" className="flex items-center gap-3.5 sm:gap-8">
          <button
            type="button"
            onClick={() => onChangeView('compare')}
            aria-current={activeView === 'compare' ? 'page' : undefined}
            className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] rounded ${
              activeView === 'compare'
                ? 'text-[#0F4C5C]'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            Compare
            {activeView === 'compare' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F4C5C]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeView('history')}
            aria-current={activeView === 'history' ? 'page' : undefined}
            className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] rounded ${
              activeView === 'history'
                ? 'text-[#0F4C5C]'
                : 'text-[#6B7280] hover:text-[#111827]'
            }`}
          >
            History{historyCount > 0 ? ` (${historyCount})` : ''}
            {activeView === 'history' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 bg-[#0F4C5C]"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Single primary account action */}
        <div className="flex items-center shrink-0">
          {!authReady ? (
            <div className="w-10 sm:w-20 h-9 rounded-lg bg-[#F3F4F6] animate-pulse" aria-hidden="true" />
          ) : user ? (
            <button
              type="button"
              onClick={onSignOut}
              title={`Signed in as ${user.email ?? user.displayName ?? 'user'}`}
              aria-label={`Sign out (${user.displayName ?? user.email ?? 'account'})`}
              className="inline-flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] sm:min-h-0 px-2.5 sm:px-3.5 py-2 text-sm font-medium text-[#374151] border border-[#D1D5DB] rounded-lg hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2"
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
              className="inline-flex items-center justify-center gap-2 min-w-[40px] min-h-[40px] sm:min-h-0 px-2.5 sm:px-3.5 py-2 text-sm font-medium text-[#0F4C5C] border border-[#0F4C5C]/25 bg-[#0F4C5C]/[0.04] rounded-lg hover:bg-[#0F4C5C]/[0.09] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F4C5C] focus-visible:ring-offset-2"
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
