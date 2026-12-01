import { BookOpen, Compass, GitCompareArrows, Target } from 'lucide-react';
import { UI_COPY } from '../copy';

export type AppTab = 'today' | 'learn' | 'review' | 'practice';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const NAV_ITEMS: readonly {
  id: AppTab;
  label: string;
  Icon: typeof Compass;
}[] = [
  { id: 'today', label: UI_COPY.tabs.today.label, Icon: Compass },
  { id: 'learn', label: UI_COPY.tabs.learn.label, Icon: BookOpen },
  { id: 'review', label: UI_COPY.tabs.review.label, Icon: GitCompareArrows },
  { id: 'practice', label: UI_COPY.tabs.practice.label, Icon: Target },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-canvas pb-safe"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4 px-1">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors ${
                isActive
                  ? 'text-accent'
                  : 'text-muted-foreground hover:bg-surface hover:text-foreground'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-accent"
                />
              )}
              <Icon
                aria-hidden="true"
                className="h-5 w-5"
                strokeWidth={isActive ? 2.3 : 1.9}
              />
              <span className="text-xs font-medium tracking-tight">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
