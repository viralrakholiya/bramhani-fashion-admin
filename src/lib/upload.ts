import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import sharp, { type Metadata } from "sharp";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const ALLOWED_SHARP_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif"]);

const ALLOWED_FOLDERS = new Set([
  "products",
  "categories",
  "collections",
  "banners",
  "brand",
  "general",
]);

export interface UploadResult {
  url: string;
  filename: string;
  size: number;
  width?: number;
  height?: number;
}

export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadValidationError";
  }
}

async function uploadToVercelBlob(params: {
  pathname: string;
  data: Buffer;
  contentType: string;
}): Promise<string> {
  const blob = await put(params.pathname, params.data, {
    access: "public",
    contentType: params.contentType,
    addRandomSuffix: false,
  });
  return blob.url;
}

async function uploadToCloudinary(params: {
  folder: string;
  publicId: string;
  data: Buffer;
  contentType: string;
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `store-uploads/${params.folder}`;
  const signBase = `folder=${fullFolder}&public_id=${params.publicId}&timestamp=${timestamp}${params.apiSecret}`;
  const signature = crypto.createHash("sha1").update(signBase).digest("hex");

  const form = new FormData();
  const bytes = new Uint8Array(params.data);
  form.append(
    "file",
    new Blob([bytes], { type: params.contentType }),
    `${params.publicId}`
  );
  form.append("api_key", params.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", fullFolder);
  form.append("public_id", params.publicId);
  form.append("signature", signature);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(params.cloudName)}/image/upload`,
    {
      method: "POST",
      body: form,
    }
  );

  const json = (await res.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!res.ok || !json.secure_url) {
    throw new Error(json.error?.message || "Cloudinary upload failed.");
  }

  return json.secure_url;
}

export async function saveUploadedImage(
  file: File,
  folder = "general"
): Promise<UploadResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    throw new UploadValidationError(
      "Unsupported file type. Allowed formats: JPG, PNG, WEBP, AVIF."
    );
  }

  if (file.size <= 0) {
    throw new UploadValidationError("Uploaded file is empty.");
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError("Image exceeds the maximum 5 MB limit.");
  }

  const safeFolder = ALLOWED_FOLDERS.has(folder) ? folder : "general";
  const buffer = Buffer.from(await file.arrayBuffer());

  let metadata: Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    throw new UploadValidationError("Invalid or corrupted image file.");
  }

  if (!metadata.format || !ALLOWED_SHARP_FORMATS.has(String(metadata.format))) {
    throw new UploadValidationError(
      "Invalid image content. Allowed formats: JPG, PNG, WEBP, AVIF."
    );
  }

  const isAvif =
    file.type.toLowerCase() === "image/avif" &&
    (metadata.format === "heif" || String(metadata.format) === "avif");
  const outputExt = isAvif ? "avif" : "webp";
  const contentType = isAvif ? "image/avif" : "image/webp";
  const uniqueStem = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
  const filename = `${uniqueStem}.${outputExt}`;

  const pipeline = sharp(buffer)
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    });

  const processed = isAvif
    ? await pipeline.avif({ quality: 80 }).toBuffer({ resolveWithObject: true })
    : await pipeline.webp({ quality: 84 }).toBuffer({ resolveWithObject: true });

  // 1. Vercel Blob (supports both BLOB_READ_WRITE_TOKEN and Vercel OIDC + BLOB_STORE_ID)
  if (
    process.env.BLOB_READ_WRITE_TOKEN?.trim() ||
    process.env.BLOB_STORE_ID?.trim()
  ) {
    const url = await uploadToVercelBlob({
      pathname: `uploads/${safeFolder}/${filename}`,
      data: processed.data,
      contentType,
    });
    return {
      url,
      filename,
      size: processed.info.size,
      width: processed.info.width,
      height: processed.info.height,
    };
  }

  // 2. Cloudinary (when CLOUDINARY_* credentials are configured)
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const cloudApiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const cloudApiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (cloudName && cloudApiKey && cloudApiSecret) {
    const url = await uploadToCloudinary({
      folder: safeFolder,
      publicId: uniqueStem,
      data: processed.data,
      contentType,
      cloudName,
      apiKey: cloudApiKey,
      apiSecret: cloudApiSecret,
    });
    return {
      url,
      filename,
      size: processed.info.size,
      width: processed.info.width,
      height: processed.info.height,
    };
  }

  // 3. Reject ephemeral filesystem writes on Vercel serverless
  if (process.env.VERCEL === "1") {
    throw new UploadValidationError(
      "Cloud image storage is not configured on Vercel. Connect a Vercel Blob store (BLOB_STORE_ID / BLOB_READ_WRITE_TOKEN) or Cloudinary credentials in Vercel Project Settings, or paste an image URL below."
    );
  }

  // 4. Local filesystem fallback for local dev / self-hosted servers
  const uploadBaseDir = path.resolve(
    /*turbopackIgnore: true*/
    process.env.UPLOAD_DIR?.trim() || "./public/uploads"
  );
  const targetDir = path.resolve(uploadBaseDir, safeFolder);

  if (!targetDir.startsWith(uploadBaseDir + path.sep)) {
    throw new UploadValidationError("Invalid upload destination.");
  }

  await fs.mkdir(targetDir, { recursive: true });
  const targetFile = path.resolve(targetDir, filename);
  await fs.writeFile(targetFile, processed.data);

  const publicPrefix = (
    process.env.PUBLIC_UPLOAD_URL?.trim() || "/uploads"
  ).replace(/\/+$/, "");

  return {
    url: `${publicPrefix}/${safeFolder}/${filename}`,
    filename,
    size: processed.info.size,
    width: processed.info.width,
    height: processed.info.height,
  };
}
