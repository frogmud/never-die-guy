/// <reference types="vite/client" />

declare module '*.svg' {
  const content: string;
  export default content;
}

/** Build-time flag from vite.config.ts: the reader's workshop art edition is on for local builds and Vercel previews, never production. */
declare const __WORKSHOP_ART__: boolean;

/** Build-time flag from vite.config.ts: Making Never Die Guy and About's link to it are on for local builds and Vercel previews, never production, until the creator's next pass. */
declare const __MAKING__: boolean;

/** The app's version from apps/web/package.json, injected by vite.config.ts. */
declare const __APP_VERSION__: string;
