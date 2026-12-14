import React from 'react';
import { BarChart3, CalendarDays, Dumbbell, FolderGit2 } from 'lucide-react';
import { AppView } from '../types/workout';

interface TopNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  hasDraft: boolean;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'workout', label: 'Dzisiejszy trening', mobileLabel: 'Trening', icon: Dumbbell },
  { id: 'history', label: 'Historia', mobileLabel: 'Historia', icon: CalendarDays },
  { id: 'progress', label: 'Progres i wykresy', mobileLabel: 'Wykresy', icon: BarChart3 },
  { id: 'plan', label: 'Plan i GitHub', mobileLabel: 'Plan / Git', icon: FolderGit2 },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onSelectView,
  hasDraft,
  onPrimaryAction,
}) => {
  return (
    <>
      <header className="md:sticky md:top-0 z-30 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B0D11]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectView('workout')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 text-left cursor-pointer"
          >
            Progres Siłowy
          </button>

          <nav aria-label="Nawigacja główna" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-[21px] h-0.5 bg-blue-600 dark:bg-blue-400" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onPrimaryAction}
              className={`px-4 py-2 min-h-[40px] text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                hasDraft
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  : 'bg-blue-600 hover:bg-blue-500 text-white'
              }`}
            >
              {hasDraft ? 'Zapisz trening' : 'Nowy trening'}
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Nawigacja mobilna"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#11141B]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
