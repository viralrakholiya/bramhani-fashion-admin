import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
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
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${outputExt}`;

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
