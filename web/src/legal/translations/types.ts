import type { LegalTabId } from '../data';

export type LegalUI = {
  pageTitle: string;
  description: string;
  versionLine: string;
  tabsLabel: string;
  summaryLabel: string;
  effectiveLine: string;
  guide: string;
  settings: string;
};

export type LegalTranslation = {
  ui: LegalUI;
  sections: Record<LegalTabId, {
    label: string;
    shortLabel: string;
    title: string;
    subtitle: string;
    summary: readonly string[];
  }>;
  articles: Record<string, {
    heading: string;
    body: readonly string[];
  }>;
};
