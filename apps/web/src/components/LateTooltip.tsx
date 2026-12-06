/**
 * MUI's Tooltip, loaded after the first paint.
 *
 * The Tooltip and Popper.js were a fifth of the first download (34 kB before
 * compression) for labels the first screen never shows: the collapsed rail's
 * names and the home page's door hints appear on a hover. This renders the
 * child alone until the Tooltip is in, then the Tooltip around it. Before the
 * swap the child carries the name the Tooltip would give it, so a screen
 * reader hears the same thing either side of it, and a child that holds focus
 * at the swap keeps it.
 *
 * The reader and the table show tooltips of their own on screens that load
 * after the shell; they import MUI's Tooltip directly.
 *
 * NEVER DIE GUY
 */

import { cloneElement, useCallback, useLayoutEffect, useRef, type ReactElement, type Ref } from 'react';
import type { TooltipProps } from '@mui/material/Tooltip';
import { late } from '../utils/late';

const tooltip = late(() => import('@mui/material/Tooltip'));

type Child = ReactElement<Record<string, unknown> & { ref?: Ref<HTMLElement> }>;

export function LateTooltip(props: TooltipProps) {
  const Tooltip = tooltip.use()?.default;
  const node = useRef<HTMLElement | null>(null);
  const refocus = useRef(false);
  const child = props.children as Child;
  // Detached before the swap removes the node, while it can still say whether it held focus.
  const track = useCallback((element: HTMLElement | null) => {
    if (!element && node.current?.contains(document.activeElement)) refocus.current = true;
    node.current = element;
  }, []);
  // Before the swap the child's own ref is ours to pass on; the Tooltip passes it on after.
  const childRef = child.props.ref;
  const trackChild = useCallback((element: HTMLElement | null) => {
    track(element);
    if (typeof childRef === 'function') childRef(element);
    else if (childRef) (childRef as { current: HTMLElement | null }).current = element;
  }, [track, childRef]);
  useLayoutEffect(() => {
    if (Tooltip && refocus.current) {
      refocus.current = false;
      node.current?.focus();
    }
  }, [Tooltip]);

  if (Tooltip) return <Tooltip {...props} ref={track} />;
  // What the Tooltip puts on its child while closed, the child's own props winning.
  const { title, describeChild } = props;
  const named = typeof title === 'string'
    ? describeChild ? { title: props.disableHoverListener ? undefined : title } : { 'aria-label': title }
    : {};
  return cloneElement(child, { ...named, ...child.props, ref: trackChild });
}
