/** File-backed review inventory. Source files and release selection are separate. */
export type InAppBucket = 'portraits' | 'panels' | 'pages' | 'isometrics' | 'covers' | 'brand';
export interface InAppAsset {
  id: string;
  name: string;
  bucket: InAppBucket;
  image: string;
  thumbnail: string;
  fileName: string;
  fullFileName?: string;
  fullImage?: string;
  fullSha256?: string;
  width: number;
  height: number;
  sha256: string;
  thumbnailSha256?: string;
  source: string;
  sourceSha256: string;
  sourceWidth?: number;
  sourceHeight?: number;
  crop?: { x: number; y: number; width: number; height: number };
  note: string;
  caption?: string;
  status: 'review' | 'ready';
  contentStatus?: string;
  spreadId?: string;
  variant?: string;
  subject?: string;
}
export interface InAppLibrary {
  version: 1;
  name: 'In-app';
  review: boolean;
  assets: InAppAsset[];
  assignments: Record<string, string>;
  expectedSpreads: { id: string; issue: number; title: string }[];
}
export function inAppAssetFor(library: InAppLibrary, slot: string) {
  return library.assets.find(asset => asset.id === library.assignments[slot]);
}
