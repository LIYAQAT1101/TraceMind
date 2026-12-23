import { RotateCcw, Sparkles } from 'lucide-react';

export type AppView = 'workspace' | 'impact' | 'history';

interface TopNavProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onNewDiagnosis: () => void;
  onLaunchWalkthrough: () => void;
  sessionCount: number;
}

export function TopNav({
  activeView,
  onNavigate,
  onNewDiagnosis,
  onLaunchWalkthrough,
  sessionCount,
}: TopNavProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'workspace', label: 'Workspace' },
    { id: 'impact', label: 'Impact' },
    { id: 'history', label: sessionCount > 0 ? `History (${sessionCount})` : 'History' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3.5 sm:gap-5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onNavigate('workspace')}
          className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700 sm:text-xl"
        >
          TraceMind
        </button>

        <nav aria-label="Primary navigation" className="flex items-center gap-3.5 sm:gap-7">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            const isHistory = item.id === 'history';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative whitespace-nowrap shrink-0 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-700 sm:text-sm ${
                  isActive
                    ? 'text-indigo-800'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {isHistory ? (
                  <>
                    History
                    {sessionCount > 0 && (
                      <span className="hidden sm:inline"> ({sessionCount})</span>
                    )}
                  </>
                ) : (
                  item.label
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-indigo-700 sm:-bottom-[19px]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onLaunchWalkthrough}
            aria-label="Launch 60s Judge Walkthrough"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-300 bg-indigo-50 px-2.5 text-xs font-semibold text-indigo-900 transition-colors duration-150 hover:border-indigo-400 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:h-auto sm:px-3.5 sm:py-2"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
            <span className="hidden lg:inline">Launch 60s Judge Walkthrough</span>
            <span className="lg:hidden">60s Tour</span>
          </button>

          <button
            type="button"
            onClick={onNewDiagnosis}
            aria-label="New Diagnosis"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-indigo-800 text-xs font-semibold text-white transition-colors duration-150 hover:bg-indigo-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:h-auto sm:w-auto sm:px-4 sm:py-2 sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">New Diagnosis</span>
          </button>
        </div>
      </div>
    </header>
  );
}
