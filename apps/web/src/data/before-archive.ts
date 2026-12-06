/** Destination for the early drawings, including links previously shared from the app. */
export function beforeArchiveUrl(art?: string | null): string {
  const url = new URL('https://kev.studio/work/never-die-guy#before-never-die-guy');
  if (art && /^[a-z0-9-]+$/.test(art)) url.searchParams.set('art', art);
  return url.href;
}

/** A saved address can still arrive through an installed app's cached shell. */
export function movedBeforeArchive({ pathname, search }: Pick<URL, 'pathname' | 'search'>): string | null {
  return /^\/before-never-die-guy\/?$/i.test(pathname)
    ? beforeArchiveUrl(new URLSearchParams(search).get('art'))
    : null;
}
