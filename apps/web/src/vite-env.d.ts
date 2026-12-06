/// <reference types="vite/client" />

declare module '*.svg' {
  const content: string;
  export default content;
}

/** Build-time flag from vite.config.ts: the reader's workshop art edition is on for local builds and Vercel previews, never production. */
declare const __WORKSHOP_ART__: boolean;

/** The app's version from apps/web/package.json, injected by vite.config.ts. */
declare const __APP_VERSION__: string;
