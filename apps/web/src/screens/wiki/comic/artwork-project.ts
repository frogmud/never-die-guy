import { useEffect, useState } from "react";
import { emptyProject, loadProject, type ArtworkProject } from "../../../../../../content/wiki/assets";

/**
 * Reads the artwork project saved for this web preview.
 *
 * Read-only. The in-page import banner was removed, so nothing in the app
 * writes this project any more - it is loaded and used for portraits and
 * reader spreads. The browser-import path is still in git history if the
 * review workflow needs it back.
 *
 * A module of its own so the shelf and the reader can read it without
 * downloading the wiki's article renderer. `review` is the content's own flag
 * (the dev server's build), passed in so this file names neither content
 * module.
 */
export function useArtwork(review: boolean) {
  const [project, setProject] = useState<ArtworkProject>(emptyProject);
  useEffect(() => {
    if (review) loadProject().then(setProject).catch(() => setProject(emptyProject));
  }, [review]);
  return { project };
}
