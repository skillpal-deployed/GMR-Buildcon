import path from "node:path";
import fs from "node:fs/promises";

// Local-disk uploads (standalone / Node hosts). Files land in /public/uploads
// and are served at /uploads/<name>. Serverless hosts (e.g. Vercel) have a
// read-only filesystem, so there the editor should paste image URLs instead.
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 8 * 1024 * 1024;

export type UploadFile = { name: string; type: string; data: Buffer };

export class UploadError extends Error {}

export async function saveUpload(file: UploadFile): Promise<string> {
  if (!/^image\//.test(file.type)) throw new UploadError("Only image files can be uploaded.");
  if (file.data.length > MAX_BYTES) throw new UploadError("Image is too large (max 8MB).");

  const ext = path.extname(file.name).toLowerCase();
  const base = path
    .basename(file.name, ext)
    .replace(/[^a-z0-9]+/gi, "-")
    .toLowerCase()
    .slice(0, 40);
  const name = `${base || "image"}-${Math.random().toString(36).slice(2, 8)}${ext}`;

  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), file.data);
  } catch {
    throw new UploadError(
      "Image uploads aren't available on this host — paste an image URL instead."
    );
  }
  return `/uploads/${name}`;
}
