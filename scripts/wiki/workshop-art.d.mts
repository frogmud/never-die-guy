import type { Plugin } from 'vite';
import type { HostedArtManifest } from '../../content/wiki/hosted-art.ts';
export const WORKSHOP_BASE: string;
export const workshopManifestPath: string;
export const workshopFilesRoot: string;
export function readWorkshopManifest(): HostedArtManifest | null;
export function workshopFiles(manifest: HostedArtManifest | null): string[];
export function workshopFile(served: string): string | undefined;
export function workshopArtPlugin(options: { on: boolean }): Plugin;
