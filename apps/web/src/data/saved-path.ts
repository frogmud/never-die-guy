/**
 * Where the wiki's Saved tab lives. Under `data/`, not `screens/wiki/`: the
 * shell's drawer links to it, and nothing of the wiki screens may ride in the
 * first download (bundle.test.ts).
 */
export const SAVED_SLUG = 'saved';
export const SAVED_PATH = `/wiki/${SAVED_SLUG}`;
