// Uploads a device photo to the couple's own Google Drive, reusing the SAME
// drive.file-scoped connection already used for the Sheet (no new scope, no
// extra consent screen). This app has no backend of its own and Sheet cells
// can't hold binary image data, so Drive is the only place that fits — every
// "photo URL" field across the app (Moodboard, Decor, Flowers, Attire, Shot
// List, Venue Comparison) can point at either a pasted external link or a
// Drive-hosted upload from here; both are just a plain string in the end.
import { invalidateToken, requestToken } from "./auth";
import { ReauthRequiredError } from "./sheets";

const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id";
const DRIVE_BASE = "https://www.googleapis.com/drive/v3/files";
// Uploads are bigger than a Sheets values call, so this gets a longer budget
// than sheets.ts's 20s.
const FETCH_TIMEOUT_MS = 30_000;

// Phone camera photos routinely run 8-20MB — way more than a thumbnail grid
// needs, slow to upload, and it eats the buyer's own Drive quota fast. Shrink
// client-side (canvas) before ever touching the network.
const MAX_DIMENSION = 1600; // longest side, px
const JPEG_QUALITY = 0.82;
// Safety cap checked AFTER compression — catches the rare image compression
// can't shrink enough (e.g. an already-tiny but absurdly detailed PNG).
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export class ImageTooLargeError extends Error {}

async function compress(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // not a decodable image (or browser lacks createImageBitmap) — size-checked below as-is
  }
  const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  return blob ?? file;
}

async function authedDriveFetch(
  url: string,
  init: RequestInit,
  allowInteractive: boolean,
  retry = true
): Promise<Response> {
  let token: string;
  try {
    token = await requestToken(false);
  } catch {
    if (!allowInteractive) {
      throw new ReauthRequiredError("Your Google connection needs a quick refresh. Tap to reconnect.");
    }
    token = await requestToken(true);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: { Authorization: `Bearer ${token}`, ...(init.headers || {}) },
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("That upload took too long. Try again in a moment.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
  if (res.status === 401 && retry) {
    invalidateToken();
    if (!allowInteractive) {
      throw new ReauthRequiredError("Your Google connection needs a quick refresh. Tap to reconnect.");
    }
    await requestToken(true);
    return authedDriveFetch(url, init, allowInteractive, false);
  }
  return res;
}

/**
 * Upload an image file to Drive and return a plain https URL any `<img src>`
 * can load with no auth header — same shape as a pasted external link, so it
 * drops straight into an existing `photoUrl`/`imageUrl` field and syncs
 * through the normal Sheets row like any other string. Files created under
 * drive.file scope are private to the app by default, so this also flips on
 * "anyone with the link can view" right after upload — without it the image
 * would upload fine but never actually render anywhere in the app.
 */
export async function uploadImageToDrive(file: File, allowInteractive: boolean): Promise<string> {
  const blob = await compress(file);
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new ImageTooLargeError(
      `That photo is still too large after resizing (${Math.round(blob.size / 1024 / 1024)}MB). Try a different photo.`
    );
  }

  const metadata = { name: `wedding-planner-${Date.now()}.jpg` };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", blob);

  const uploadRes = await authedDriveFetch(UPLOAD_URL, { method: "POST", body: form }, allowInteractive);
  if (!uploadRes.ok) {
    const text = await uploadRes.text().catch(() => "");
    throw new Error(`Upload failed (${uploadRes.status}): ${text.slice(0, 200)}`);
  }
  const { id } = (await uploadRes.json()) as { id: string };

  const permRes = await authedDriveFetch(
    `${DRIVE_BASE}/${id}/permissions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "reader", type: "anyone" }),
    },
    allowInteractive
  );
  if (!permRes.ok) {
    const text = await permRes.text().catch(() => "");
    throw new Error(`Couldn't make that photo viewable (${permRes.status}): ${text.slice(0, 200)}`);
  }

  return `https://drive.google.com/thumbnail?id=${id}&sz=w1000`;
}
