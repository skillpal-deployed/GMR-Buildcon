import path from "node:path";
import fs from "node:fs/promises";

// Image uploads.
//  - Production (Vercel): Supabase Storage, public bucket "uploads" (created
//    automatically on first upload). Needs SUPABASE_SERVICE_ROLE_KEY; the
//    project URL is derived from DATABASE_URL (or set SUPABASE_URL).
//  - Without that key (local dev / Node hosts): files land in /public/uploads.
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const MAX_BYTES = 8 * 1024 * 1024;
const BUCKET = process.env.SUPABASE_BUCKET || "uploads";
const ALLOWED = /^image\/(jpeg|png|webp|gif|avif)$/;

export type UploadFile = { name: string; type: string; data: Buffer };

export class UploadError extends Error {}

function supabaseUrl(): string | null {
  if (process.env.SUPABASE_URL) return process.env.SUPABASE_URL.replace(/\/$/, "");
  const db = process.env.DATABASE_URL || "";
  const ref =
    db.match(/@db\.([a-z0-9]+)\.supabase\.co/i)?.[1] || // direct
    db.match(/\/\/postgres\.([a-z0-9]+):/i)?.[1]; // pooler
  return ref ? `https://${ref}.supabase.co` : null;
}

function supabaseKey(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || null;
}

function fileName(file: UploadFile): string {
  const extFromType = "." + file.type.split("/")[1].replace("jpeg", "jpg");
  const ext = path.extname(file.name).toLowerCase();
  const base = path
    .basename(file.name, ext)
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 50);
  // Keep the descriptive name (good for image SEO) + a short random suffix.
  const safeExt = /^\.[a-z0-9]{2,5}$/.test(ext) ? ext : extFromType;
  return `${base || "image"}-${Math.random().toString(36).slice(2, 7)}${safeExt}`;
}

export async function saveUpload(file: UploadFile): Promise<string> {
  if (!ALLOWED.test(file.type))
    throw new UploadError("Only JPG, PNG, WebP, GIF or AVIF images can be uploaded.");
  if (file.data.length > MAX_BYTES) throw new UploadError("Image is too large (max 8MB).");

  const name = fileName(file);
  const base = supabaseUrl();
  const key = supabaseKey();
  if (base && key) return uploadToSupabase(base, key, file, name);

  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, name), file.data);
  } catch {
    throw new UploadError(
      "Image uploads aren't configured on this host yet (SUPABASE_SERVICE_ROLE_KEY missing) — paste an image URL instead."
    );
  }
  return `/uploads/${name}`;
}

async function uploadToSupabase(base: string, key: string, file: UploadFile, name: string) {
  const now = new Date();
  const objectPath = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${name}`;
  const auth = { apikey: key, Authorization: `Bearer ${key}` };

  const put = () =>
    fetch(`${base}/storage/v1/object/${BUCKET}/${objectPath}`, {
      method: "POST",
      headers: {
        ...auth,
        "Content-Type": file.type,
        "Cache-Control": "max-age=31536000",
        "x-upsert": "false",
      },
      body: new Uint8Array(file.data),
    });

  let res = await put();
  if (!res.ok && (await isMissingBucket(res))) {
    const created = await fetch(`${base}/storage/v1/bucket`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({
        id: BUCKET,
        name: BUCKET,
        public: true,
        file_size_limit: MAX_BYTES,
        allowed_mime_types: ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"],
      }),
    });
    if (!created.ok && created.status !== 409) {
      console.error("[upload] bucket create failed", created.status, await created.text());
      throw new UploadError("Couldn't set up image storage — check SUPABASE_SERVICE_ROLE_KEY.");
    }
    res = await put();
  }
  if (!res.ok) {
    console.error("[upload] supabase upload failed", res.status, await res.text().catch(() => ""));
    throw new UploadError(
      res.status === 401 || res.status === 403
        ? "Image storage rejected the upload — check SUPABASE_SERVICE_ROLE_KEY."
        : "Upload failed — please try again."
    );
  }
  return `${base}/storage/v1/object/public/${BUCKET}/${objectPath}`;
}

async function isMissingBucket(res: Response): Promise<boolean> {
  if (res.status !== 404 && res.status !== 400) return false;
  const text = await res.clone().text().catch(() => "");
  return /bucket not found/i.test(text);
}
