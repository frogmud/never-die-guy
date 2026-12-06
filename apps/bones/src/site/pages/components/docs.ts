/**
 * The component pages, keyed by registry slug. App.tsx makes one route per
 * entry, and nav.ts marks the same slugs documented, so adding a page is
 * one file here and one flag there.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K): LazyExoticComponent<ComponentType> =>
  lazy(() => load().then((m) => ({ default: m[name] })));

export const COMPONENT_DOCS: Record<string, LazyExoticComponent<ComponentType>> = {
  button: page(() => import('./ButtonDoc'), 'ButtonDoc'),
  chip: page(() => import('./ChipDoc'), 'ChipDoc'),
  'data-badge': page(() => import('./DataBadgeDoc'), 'DataBadgeDoc'),
  'base-card': page(() => import('./BaseCardDoc'), 'BaseCardDoc'),
  'stat-card': page(() => import('./StatCardDoc'), 'StatCardDoc'),
  'status-banner': page(() => import('./StatusBannerDoc'), 'StatusBannerDoc'),
  switch: page(() => import('./SwitchDoc'), 'SwitchDoc'),
  checkbox: page(() => import('./CheckboxDoc'), 'CheckboxDoc'),
  'text-field': page(() => import('./TextFieldDoc'), 'TextFieldDoc'),
  'icon-button': page(() => import('./IconButtonDoc'), 'IconButtonDoc'),
  link: page(() => import('./LinkDoc'), 'LinkDoc'),
  tab: page(() => import('./TabDoc'), 'TabDoc'),
  'linear-progress': page(() => import('./LinearProgressDoc'), 'LinearProgressDoc'),
  'menu-button': page(() => import('./MenuButtonDoc'), 'MenuButtonDoc'),
  'artwork-placeholder': page(() => import('./ArtworkPlaceholderDoc'), 'ArtworkPlaceholderDoc'),
  select: page(() => import('./SelectDoc'), 'SelectDoc'),
  textarea: page(() => import('./TextareaDoc'), 'TextareaDoc'),
  autocomplete: page(() => import('./AutocompleteDoc'), 'AutocompleteDoc'),
  'section-header': page(() => import('./SectionHeaderDoc'), 'SectionHeaderDoc'),
  'card-header': page(() => import('./CardHeaderDoc'), 'CardHeaderDoc'),
  'page-header': page(() => import('./PageHeaderDoc'), 'PageHeaderDoc'),
  'dialog-header': page(() => import('./DialogHeaderDoc'), 'DialogHeaderDoc'),
  drawer: page(() => import('./DrawerDoc'), 'DrawerDoc'),
  menu: page(() => import('./MenuDoc'), 'MenuDoc'),
  'list-item-row': page(() => import('./ListItemRowDoc'), 'ListItemRowDoc'),
  'setting-row': page(() => import('./SettingRowDoc'), 'SettingRowDoc'),
  'data-table': page(() => import('./DataTableDoc'), 'DataTableDoc'),
  'empty-state': page(() => import('./EmptyStateDoc'), 'EmptyStateDoc'),
  'circle-icon': page(() => import('./CircleIconDoc'), 'CircleIconDoc'),
};
