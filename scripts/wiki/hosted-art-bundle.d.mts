import type { Plugin } from 'vite';
import type { HostedArtManifest } from '../../content/wiki/hosted-art.ts';
/** `base` moves every served address from the ledger's own base to that one (the standalone game's `./comic`). */
export interface HostedArtOptions { base?: string }
export function slimHostedArt(manifest: HostedArtManifest, options?: HostedArtOptions): HostedArtManifest;
export function hostedArtBundlePlugin(options?: HostedArtOptions): Plugin;
