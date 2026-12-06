/**
 * An accessibility audit of a mounted page, for jsdom.
 *
 * The part of an audit node can see without layout or colour: names, ids,
 * aria references, roles, keyboard reachability, landmarks and headings.
 * Shared by the web app's robustness test and HERO CORP's pages test, so
 * every site in the repo is held to the same rules. Each hit is a string
 * (the rule, the page, the element described in words), never a node: a
 * failing assertion that held a node would inspect the whole jsdom graph.
 *
 * NEVER DIE GUY
 */

export const ROLES = new Set(['alert', 'alertdialog', 'application', 'article', 'banner', 'button', 'cell', 'checkbox', 'columnheader', 'combobox', 'complementary', 'contentinfo', 'definition', 'dialog', 'directory', 'document', 'feed', 'figure', 'form', 'grid', 'gridcell', 'group', 'heading', 'img', 'link', 'list', 'listbox', 'listitem', 'log', 'main', 'marquee', 'math', 'menu', 'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'navigation', 'none', 'note', 'option', 'presentation', 'progressbar', 'radio', 'radiogroup', 'region', 'row', 'rowgroup', 'rowheader', 'scrollbar', 'search', 'searchbox', 'separator', 'slider', 'spinbutton', 'status', 'switch', 'tab', 'table', 'tablist', 'tabpanel', 'term', 'textbox', 'timer', 'toolbar', 'tooltip', 'tree', 'treegrid', 'treeitem', 'generic', 'meter']);
export const ARIA = new Set(['aria-activedescendant', 'aria-atomic', 'aria-autocomplete', 'aria-busy', 'aria-checked', 'aria-colcount', 'aria-colindex', 'aria-colspan', 'aria-controls', 'aria-current', 'aria-describedby', 'aria-description', 'aria-details', 'aria-disabled', 'aria-dropeffect', 'aria-errormessage', 'aria-expanded', 'aria-flowto', 'aria-grabbed', 'aria-haspopup', 'aria-hidden', 'aria-invalid', 'aria-keyshortcuts', 'aria-label', 'aria-labelledby', 'aria-level', 'aria-live', 'aria-modal', 'aria-multiline', 'aria-multiselectable', 'aria-orientation', 'aria-owns', 'aria-placeholder', 'aria-posinset', 'aria-pressed', 'aria-readonly', 'aria-relevant', 'aria-required', 'aria-roledescription', 'aria-rowcount', 'aria-rowindex', 'aria-rowspan', 'aria-selected', 'aria-setsize', 'aria-sort', 'aria-valuemax', 'aria-valuemin', 'aria-valuenow', 'aria-valuetext']);
const REFS = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'aria-activedescendant', 'aria-errormessage', 'aria-details', 'aria-flowto'];
/** Roles that make an element a control. */
const WIDGET_ROLES = ['button', 'link', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'checkbox', 'switch', 'radio', 'option', 'slider', 'combobox', 'textbox', 'searchbox', 'spinbutton'];
export const CONTROLS = `button, a[href], input:not([type="hidden"]), select, textarea, ${WIDGET_ROLES.map((r) => `[role="${r}"]`).join(', ')}`;
export const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable="true"]';

export type Rule = 'name' | 'img-alt' | 'dup-id' | 'aria-ref' | 'tabindex' | 'nested' | 'hidden-focus' | 'landmarks' | 'headings' | 'dialog-name' | 'tablist' | 'roles' | 'aria-attrs' | 'labels' | 'menu' | 'same-name' | 'lcp';
export interface Violation { rule: Rule; where: string; detail: string }

/** Whether an element or an ancestor is hidden from assistive technology. */
export function hiddenFromAT(el: Element): boolean {
  for (let e: Element | null = el; e; e = e.parentElement) {
    if (e.getAttribute('aria-hidden') === 'true' || e.hasAttribute('hidden')) return true;
  }
  return false;
}

/** The text a screen reader would read inside `el`: text nodes, alts and svg titles, skipping hidden subtrees. */
function textOf(el: Element): string {
  if (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('hidden')) return '';
  if (el.tagName === 'IMG') return el.getAttribute('alt') ?? '';
  if (el.tagName === 'svg') return el.getAttribute('aria-label') ?? el.querySelector('title')?.textContent ?? '';
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return '';
  const label = el.getAttribute('aria-label');
  if (label) return label;
  let text = '';
  for (const node of el.childNodes) {
    if (node.nodeType === 3) text += node.textContent ?? '';
    else if (node.nodeType === 1) text += ' ' + textOf(node as Element) + ' ';
  }
  return text;
}

/** A compact accessible-name computation, enough to tell a named control from an unnamed one, and where the name came from. */
export function accessibleName(el: Element, labels: Map<string, Element> = labelsOf(el.ownerDocument)): { name: string; from: string } {
  const doc = el.ownerDocument;
  const by = el.getAttribute('aria-labelledby');
  if (by) {
    const text = by.split(/\s+/).map((id) => doc.getElementById(id)?.textContent ?? '').join(' ').trim();
    if (text) return { name: text, from: 'aria-labelledby' };
  }
  const label = el.getAttribute('aria-label')?.trim();
  if (label) return { name: label, from: 'aria-label' };
  if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.getAttribute('role') === 'combobox') {
    const id = el.getAttribute('id');
    const forLabel = id ? labels.get(id) : undefined;
    if (forLabel?.textContent?.trim()) return { name: forLabel.textContent.trim(), from: 'label' };
    const wrap = el.closest('label');
    if (wrap?.textContent?.trim()) return { name: wrap.textContent.trim(), from: 'label' };
    const type = el.getAttribute('type');
    if (type === 'submit' || type === 'button') { const v = el.getAttribute('value')?.trim(); if (v) return { name: v, from: 'value' }; }
  }
  if (el.tagName === 'IMG') return { name: (el.getAttribute('alt') ?? '').trim(), from: 'alt' };
  const text = textOf(el).replace(/\s+/g, ' ').trim();
  if (text) return { name: text, from: 'content' };
  const title = el.getAttribute('title')?.trim();
  if (title) return { name: title, from: 'title' };
  const placeholder = el.getAttribute('placeholder')?.trim();
  if (placeholder) return { name: placeholder, from: 'placeholder' };
  return { name: '', from: 'none' };
}

/** Every `label[for]` on the page, by the id it names. */
export function labelsOf(doc: Document): Map<string, Element> {
  const labels = new Map<string, Element>();
  for (const l of doc.body.querySelectorAll('label[for]')) labels.set(l.getAttribute('for')!, l);
  return labels;
}

/** An element in words: tag, id, two of its own classes, role. */
export const describe = (el: Element) => {
  const id = el.getAttribute('id');
  const cls = (el.getAttribute('class') ?? '').split(/\s+/).filter((c) => c && !/^css-|^Mui.*-root$/.test(c)).slice(0, 2).join('.');
  const role = el.getAttribute('role');
  return `${el.tagName.toLowerCase()}${id ? `#${id}` : ''}${cls ? `.${cls}` : ''}${role ? `[role=${role}]` : ''}`;
};

/** Audits the whole document (portals included) for the page at `where`. */
export function audit(doc: Document, where: string): Violation[] {
  const out: Violation[] = [];
  const add = (rule: Rule, detail: string) => { if (!out.some((v) => v.rule === rule && v.detail === detail)) out.push({ rule, where, detail }); };
  const all = [...doc.body.querySelectorAll('*')];
  const labels = labelsOf(doc);

  // Names.
  const named: { name: string; target: string; el: Element }[] = [];
  for (const el of doc.body.querySelectorAll(CONTROLS)) {
    if (hiddenFromAT(el)) continue;
    const { name, from } = accessibleName(el, labels);
    if (!name) add('name', `${describe(el)} has no accessible name`);
    else if (from === 'title' || from === 'placeholder') add('name', `${describe(el)} is named only by its ${from} ("${name.slice(0, 40)}")`);
    // A link within the page (a citation's backlinks, say) is read in its entry's context; the rule is for links that leave it.
    else if (el.tagName === 'A' && !(el.getAttribute('href') ?? '').startsWith('#')) named.push({ name: name.toLowerCase(), target: el.getAttribute('href') ?? '', el });
  }
  // Two links with the same name must go to the same place (2.4.4).
  const byName = new Map<string, Set<string>>();
  for (const { name, target } of named) byName.set(name, (byName.get(name) ?? new Set()).add(target));
  for (const [name, targets] of byName) if (targets.size > 1) add('same-name', `${targets.size} links named "${name.slice(0, 40)}" go to ${[...targets].slice(0, 3).join(', ')}${targets.size > 3 ? ', ...' : ''}`);
  for (const img of doc.body.querySelectorAll('img')) {
    if (!img.hasAttribute('alt')) add('img-alt', `${describe(img)} src=${(img.getAttribute('src') ?? '').split('/').pop()?.slice(0, 40)} has no alt attribute`);
    else if (/\.(png|webp|jpe?g|svg|gif)$/i.test(img.getAttribute('alt') ?? '')) add('img-alt', `${describe(img)} alt is a file name`);
  }
  // The first picture on the page is the largest paint more often than not; lazy-loading it waits for layout.
  const first = (doc.body.querySelector('main') ?? doc.body).querySelector('img');
  if (first && first.getAttribute('loading') === 'lazy' && !hiddenFromAT(first)) add('lcp', `the first picture (${(first.getAttribute('src') ?? '').split('/').pop()?.slice(0, 40)}) is loading="lazy"`);

  // Ids and references.
  const ids = new Map<string, number>();
  for (const el of all) { const id = el.getAttribute('id'); if (id) ids.set(id, (ids.get(id) ?? 0) + 1); }
  for (const [id, n] of ids) if (n > 1) add('dup-id', `id="${id}" appears ${n} times`);
  for (const el of all) {
    for (const attr of REFS) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      for (const id of value.split(/\s+/)) if (id && !doc.getElementById(id)) add('aria-ref', `${describe(el)} ${attr}="${id}" points at nothing`);
    }
  }
  for (const [id, label] of labels) if (!doc.getElementById(id)) add('labels', `${describe(label)} for="${id}" points at nothing`);

  // Keyboard.
  for (const el of all) {
    const tabindex = el.getAttribute('tabindex');
    if (tabindex && Number(tabindex) > 0) add('tabindex', `${describe(el)} has tabindex=${tabindex}`);
  }
  for (const el of doc.body.querySelectorAll(CONTROLS)) {
    if (hiddenFromAT(el)) continue;
    const outer = el.parentElement?.closest(CONTROLS);
    if (outer && !(el.getAttribute('role') === 'tab' && outer.getAttribute('role') === 'tablist')) add('nested', `${describe(el)} is inside ${describe(outer)}`);
  }
  for (const el of doc.body.querySelectorAll(FOCUSABLE)) {
    // A control taken out of the tab order (tabindex -1) is not reachable, so hiding it is fine: MUI's measuring textarea, for one.
    if (el.getAttribute('tabindex') === '-1') continue;
    // A closed drawer MUI keeps mounted is visibility: hidden, out of the tab order in a browser.
    if (el.closest('.MuiModal-hidden')) continue;
    if (hiddenFromAT(el)) add('hidden-focus', `${describe(el)} is focusable inside aria-hidden`);
  }

  // Structure.
  const mains = doc.body.querySelectorAll('main, [role="main"]').length;
  if (mains !== 1) add('landmarks', `${mains} main landmarks`);
  const h1s = [...doc.body.querySelectorAll('h1, [role="heading"][aria-level="1"]')].filter((h) => !hiddenFromAT(h)).length;
  if (h1s !== 1) add('landmarks', `${h1s} h1 headings`);
  const navs = [...doc.body.querySelectorAll('nav, [role="navigation"]')].filter((n) => !hiddenFromAT(n));
  if (navs.length > 1) for (const nav of navs) if (!accessibleName(nav, labels).name || accessibleName(nav, labels).from === 'content') add('landmarks', `${describe(nav)} is one of ${navs.length} navigations and has no name`);
  let level = 0;
  for (const h of doc.body.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    if (hiddenFromAT(h)) continue;
    const n = Number(h.tagName[1]);
    if (level && n > level + 1) add('headings', `${h.tagName.toLowerCase()} "${(h.textContent ?? '').trim().slice(0, 40)}" follows an h${level}`);
    level = n;
    // A heading inside a heading, or inside a button, is read twice or not at all.
    const inside = h.parentElement?.closest('h1, h2, h3, h4, h5, h6, button, a[href]');
    if (inside) add('headings', `${h.tagName.toLowerCase()} "${(h.textContent ?? '').trim().slice(0, 40)}" is inside ${describe(inside)}`);
  }
  for (const d of doc.body.querySelectorAll('[role="dialog"], [role="alertdialog"]')) {
    if (hiddenFromAT(d)) continue;
    const { name, from } = accessibleName(d, labels);
    if (!name || from === 'content') add('dialog-name', `${describe(d)} has no aria-label or aria-labelledby`);
  }
  for (const t of doc.body.querySelectorAll('[role="tablist"]')) {
    if (hiddenFromAT(t)) continue;
    if (!t.getAttribute('aria-label') && !t.getAttribute('aria-labelledby')) add('tablist', `${describe(t)} has no name`);
    for (const tab of t.querySelectorAll('[role="tab"]')) {
      if (!tab.hasAttribute('aria-selected')) add('tablist', `${describe(tab)} has no aria-selected`);
      if (tab.tagName !== 'BUTTON' && !tab.hasAttribute('tabindex')) add('tablist', `${describe(tab)} cannot take focus`);
    }
  }
  for (const m of doc.body.querySelectorAll('[role="menu"], [role="menubar"]')) {
    if (hiddenFromAT(m)) continue;
    if (!m.querySelector('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')) add('menu', `${describe(m)} holds no menu items`);
  }
  for (const el of all) {
    const role = el.getAttribute('role');
    if (role && !role.split(/\s+/).every((r) => ROLES.has(r))) add('roles', `${describe(el)} has role="${role}"`);
    // A native control with a role that is not a widget's loses its semantics: a button that is a list item is not a button any more.
    if (role && (el.tagName === 'BUTTON' || el.tagName === 'A' && el.hasAttribute('href') || el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') && !WIDGET_ROLES.includes(role) && !hiddenFromAT(el)) add('roles', `${describe(el)} is a control with role="${role}"`);
    for (const attr of el.getAttributeNames()) if (attr.startsWith('aria-') && !ARIA.has(attr)) add('aria-attrs', `${describe(el)} has ${attr}`);
  }
  for (const l of doc.body.querySelectorAll('label')) {
    if (hiddenFromAT(l)) continue;
    if (!l.getAttribute('for') && !l.querySelector('input, select, textarea')) add('labels', `${describe(l)} "${(l.textContent ?? '').trim().slice(0, 30)}" labels nothing`);
  }
  return out;
}

/** The rules, with the sentence each test carries. */
export const RULES: Record<Rule, string> = {
  name: 'every control has an accessible name, and not only from a title or a placeholder',
  'img-alt': 'every image has an alt attribute that is not a file name',
  'dup-id': 'no id is used twice on a page',
  'aria-ref': 'every aria reference points at an element on the page',
  labels: 'every label labels a control',
  tabindex: 'no positive tabindex',
  nested: 'no control is nested inside another control',
  'hidden-focus': 'nothing reachable by Tab hides under aria-hidden',
  landmarks: 'one main, one h1, and every navigation of several is named',
  headings: 'headings never skip a level and never sit inside a heading or a control',
  'dialog-name': 'every dialog is named',
  tablist: 'every tablist is named and every tab has aria-selected and can take focus',
  menu: 'every menu holds menu items',
  roles: 'every role is a real ARIA role and no native control is given a role that is not a widget\'s',
  'aria-attrs': 'every aria attribute is a real one',
  'same-name': 'links that share a name go to the same place',
  lcp: 'the first picture on a page is not lazy-loaded',
};
