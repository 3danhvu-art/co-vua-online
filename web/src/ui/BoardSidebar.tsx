import { type KeyboardEvent, type ReactNode, useId, useState } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import './board-sidebar.css';

export type BoardSidebarTab = {
  id: string;
  label: string;
  shortLabel?: string;
  meta?: string;
  className?: string;
  content: ReactNode;
};

export default function BoardSidebar({ tabs, defaultTab = tabs[0].id, className = '' }: {
  tabs: readonly BoardSidebarTab[];
  defaultTab?: string;
  className?: string;
}) {
  const { t } = useLocale();
  const id = useId();
  const [selected, setSelected] = useState(defaultTab);
  const active = tabs.some((tab) => tab.id === selected) ? selected : tabs[0].id;

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = tabs.findIndex((tab) => tab.id === active);
    let next: number;
    switch (event.key) {
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    setSelected(tabs[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  }

  return (
    <aside className={`wc-panel wc-board-sidebar ${className}`}>
      <div className="wc-board-tabs" role="tablist" aria-label={t('boardPanels')} onKeyDown={handleKey}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            id={`${id}-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-label={tab.label}
            aria-selected={tab.id === active}
            aria-controls={`${id}-panel-${tab.id}`}
            tabIndex={tab.id === active ? 0 : -1}
            onClick={() => setSelected(tab.id)}
          >
            <span>{tab.shortLabel ?? tab.label}</span>
            {tab.meta !== undefined && <small>{tab.meta}</small>}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          id={`${id}-panel-${tab.id}`}
          className={`wc-board-tabpanel ${tab.className ?? ''}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab.id}`}
          tabIndex={0}
          hidden={tab.id !== active}
        >
          {tab.content}
        </div>
      ))}
    </aside>
  );
}
