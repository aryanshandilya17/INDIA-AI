import {
  BarChart3,
  CheckSquare,
  Layers,
  LayoutDashboard,
  Moon,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { ShowcaseProject, ViewId } from '../types';

interface SidebarProps {
  project: ShowcaseProject;
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: ViewId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'benchmarks', label: 'Benchmarks', icon: BarChart3 },
  { id: 'milestones', label: 'Milestones', icon: CheckSquare },
  { id: 'team', label: 'Team & Links', icon: Users },
];

export function Sidebar({
  project,
  activeView,
  onSelectView,
  isDark,
  onToggleTheme,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const completedMilestones = project.milestones.filter(
    (m) => m.status === 'Completed'
  ).length;

  const handleNav = (id: ViewId) => {
    onSelectView(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-6 dark:bg-slate-900">
      <div>
        <div className="flex items-center justify-between px-3">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="text-left focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span className="block font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
              {project.projectName}
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-1 px-3 text-xs text-slate-500 dark:text-slate-400">
          {project.competitionName} · {project.organizer}
        </p>

        <nav aria-label="Dashboard sections" className="mt-8 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700/8 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4 shrink-0 stroke-[1.75]" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
        <div className="px-3">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Competition Stage
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {project.currentRound}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular">
            <span>Milestones</span>
            <span>
              {completedMilestones}/{project.milestones.length} done
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-700 transition-transform duration-200 dark:bg-blue-500"
              style={{
                width: `${
                  project.milestones.length
                    ? Math.round(
                        (completedMilestones / project.milestones.length) * 100
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-50 whitespace-nowrap"
        >
          <span>{isDark ? 'Light theme' : 'Dark theme'}</span>
          {isDark ? (
            <Sun className="h-4 w-4 shrink-0 stroke-[1.75]" />
          ) : (
            <Moon className="h-4 w-4 shrink-0 stroke-[1.75]" />
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Dismiss navigation backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 shadow-xl dark:border-slate-800">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
