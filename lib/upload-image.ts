// Browser-side image upload used by the admin. Large photos are resized
// (max 2000px) and re-encoded to WebP before upload: pages load faster (good
// for SEO) and the file stays under Vercel's 4.5MB request limit.

const MAX_DIM = 2000;
const MAX_UPLOAD = 4 * 1024 * 1024;

async function encode(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, 0.85));
}

async function shrink(file: File): Promise<Blob | null> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_DIM / Math.max(bmp.width, bmp.height));
  // Already small and modern — upload as-is.
  if (scale === 1 && file.size < 400 * 1024) {
    bmp.close();
    return null;
  }
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();

  let out = await encode(canvas, "image/webp");
  // Browsers without WebP encoding silently return PNG — fall back to JPEG for photos.
  if (out && out.type !== "image/webp" && file.type === "image/jpeg") out = await encode(canvas, "image/jpeg");
  if (!out) return null;
  if (scale === 1 && out.size >= file.size) return null; // re-encoding didn't help
  return out;
}

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");

  let blob: Blob = file;
  let name = file.name;
  if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
    try {
      const small = await shrink(file);
      if (small) {
        blob = small;
        const ext = small.type === "image/webp" ? "webp" : small.type === "image/jpeg" ? "jpg" : "png";
        name = name.replace(/\.[^.]+$/, "") + "." + ext;
      }
    } catch {
      /* fall back to the original file */
    }
  }
  if (blob.size > MAX_UPLOAD) throw new Error("Image is too large — please use one under 4MB.");

  const fd = new FormData();
  fd.append("file", blob, name);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
  if (res.ok && json.ok && json.url) return json.url;
  throw new Error(json.error || (res.status === 413 ? "Image is too large." : "Upload failed — please try again."));
}
