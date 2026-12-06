/** Local creator projects. No server uploads, source writes, or filesystem picker dependency. */
export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Artwork {
  id: string;
  revision: number;
  name: string;
  sha256: string;
  width: number;
  height: number;
  original: string;
  image: string;
  crop: Crop;
}
export interface ArtworkProject {
  version: 1;
  assets: Artwork[];
  assignments: Record<string, string>;
}
export const emptyProject = (): ArtworkProject => ({
  version: 1,
  assets: [],
  assignments: {},
});
export const MAX_PROJECT_BYTES = 300 * 1024 * 1024;
const dataImage = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
const validId = /^[a-z0-9-]{1,100}$/;
const slotPattern =
  /^((portrait|thumbnail):[a-z0-9-]+:[a-z0-9-]+|gallery:[a-z0-9-]+:[a-z0-9-]+:v1-\d{3}|reader:v1-\d{3}|cover:issue-[1-8]|matter:v1-[a-z0-9-]+)$/;
export function validateProject(input: unknown): ArtworkProject {
  const p = input as ArtworkProject;
  if (
    !p ||
    p.version !== 1 ||
    !Array.isArray(p.assets) ||
    p.assets.length > 150 ||
    !p.assignments ||
    typeof p.assignments !== "object" ||
    Array.isArray(p.assignments)
  )
    throw new Error("Not a supported artwork project.");
  if (JSON.stringify(input).length > MAX_PROJECT_BYTES)
    throw new Error("Project exceeds the 300 MB working-batch limit.");
  const ids = new Set<string>();
  const assets = p.assets.map((a) => {
    if (
      !a ||
      !validId.test(a.id) ||
      ids.has(a.id) ||
      typeof a.name !== "string" ||
      a.name.length > 250 ||
      !/^[a-f0-9]{64}$/.test(a.sha256) ||
      !Number.isInteger(a.revision) ||
      a.revision < 1 ||
      typeof a.original !== "string" ||
      typeof a.image !== "string" ||
      !dataImage.test(a.original) ||
      !dataImage.test(a.image)
    )
      throw new Error("Invalid or duplicate artwork.");
    ids.add(a.id);
    if (
      !Number.isInteger(a.width) ||
      !Number.isInteger(a.height) ||
      a.width < 1 ||
      a.height < 1 ||
      a.width * a.height > 80_000_000
    )
      throw new Error("Unsupported image dimensions.");
    const c = a.crop;
    if (
      !c ||
      ![c.x, c.y, c.width, c.height].every(Number.isInteger) ||
      c.x < 0 ||
      c.y < 0 ||
      c.width < 1 ||
      c.height < 1 ||
      c.x + c.width > a.width ||
      c.y + c.height > a.height
    )
      throw new Error("Crop falls outside the original image.");
    return {
      id: a.id,
      revision: a.revision,
      name: a.name,
      sha256: a.sha256,
      width: a.width,
      height: a.height,
      original: a.original,
      image: a.image,
      crop: { ...c },
    };
  });
  const assignments: Record<string, string> = {};
  for (const [slot, id] of Object.entries(p.assignments)) {
    if (!slotPattern.test(slot) || typeof id !== "string" || !ids.has(id))
      throw new Error("Artwork destination is invalid or missing its asset.");
    assignments[slot] = id;
  }
  return { version: 1, assets, assignments };
}
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("ndg-comic-artwork", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("project");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        new Error(
          "Browser storage unavailable. Export a project to keep your changes."
        )
      );
  });
}
export async function loadProject(): Promise<ArtworkProject> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("project", "readonly");
    const request = tx.objectStore("project").get("current");
    request.onsuccess = () => {
      try {
        resolve(
          request.result ? validateProject(request.result) : emptyProject()
        );
      } catch (e) {
        reject(e);
      }
    };
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}
export async function saveProject(project: ArtworkProject) {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("project", "readwrite");
    tx.objectStore("project").put(validateProject(project), "current");
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(
        new Error(
          "Could not save. Browser storage may be full; export this project now."
        )
      );
    };
  });
}
export async function readProject(file: File) {
  if (file.size > MAX_PROJECT_BYTES)
    throw new Error(
      "Project exceeds the 300 MB import limit. Use a smaller working batch."
    );
  const project = validateProject(JSON.parse(await file.text()));
  const checked = new Set<string>();
  for (const asset of project.assets) {
    if (!checked.has(asset.sha256)) {
      const source = await (await fetch(asset.original)).arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", source);
      const hash = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0")
      ).join("");
      if (hash !== asset.sha256)
        throw new Error(
          "Original image checksum does not match. Import an intact project export."
        );
      checked.add(asset.sha256);
    }
    const image = await decodeImage(asset.image);
    if (
      image.naturalWidth !== asset.crop.width ||
      image.naturalHeight !== asset.crop.height
    )
      throw new Error(
        "Prepared image dimensions do not match the crop recipe."
      );
  }
  return project;
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function exportProject(project: ArtworkProject) {
  downloadBlob(
    new Blob([JSON.stringify(project)], { type: "application/json" }),
    "ndg-artwork-project.json"
  );
}
export function imageFor(project: ArtworkProject, slot: string) {
  return project.assets.find((a) => a.id === project.assignments[slot])?.image;
}
export function decodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("Could not decode this image. Use PNG, JPEG, or WebP."));
    img.src = src;
  });
}
export async function cropImage(original: string, crop: Crop) {
  const img = await decodeImage(original);
  if (
    ![crop.x, crop.y, crop.width, crop.height].every(Number.isInteger) ||
    crop.x < 0 ||
    crop.y < 0 ||
    crop.width < 1 ||
    crop.height < 1 ||
    crop.x + crop.width > img.naturalWidth ||
    crop.y + crop.height > img.naturalHeight
  )
    throw new Error("Crop must be inside the original image.");
  const canvas = document.createElement("canvas");
  canvas.width = crop.width;
  canvas.height = crop.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image preparation unavailable.");
  context.drawImage(
    img,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height
  );
  const result = canvas.toDataURL("image/png");
  if (result === "data:,")
    throw new Error(
      "This canvas is too large for the browser. Try a smaller export."
    );
  return result;
}
export async function importArtwork(
  file: File,
  id: string = crypto.randomUUID(),
  revision = 1
): Promise<Artwork> {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 60 * 1024 * 1024
  )
    throw new Error("Use a PNG, JPEG, or WebP under 60 MB.");
  const bytes = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const sha256 = Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");
  const original = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
  const img = await decodeImage(original);
  const width = img.naturalWidth,
    height = img.naturalHeight;
  if (width * height > 80_000_000)
    throw new Error("Use an image under 80 megapixels for this working batch.");
  return {
    id,
    revision,
    name: file.name,
    sha256,
    width,
    height,
    original,
    image: original,
    crop: { x: 0, y: 0, width, height },
  };
}
export function splitCrops(width: number, height: number): [Crop, Crop] {
  if (width < 2) throw new Error("Image is too narrow to split.");
  const left = Math.floor(width / 2);
  return [
    { x: 0, y: 0, width: left, height },
    { x: left, y: 0, width: width - left, height },
  ];
}
