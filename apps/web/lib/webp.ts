import { BACKGROUND_BYTES } from "@trueteams/api-contracts"

/** Wide enough for a full screen; larger ones only cost time. */
const LONGEST = 1920
/** Larger pictures could take all the memory of a phone. */
const LARGEST_FILE = 30 * 1024 * 1024

/** The size that fits within `longest`, never larger than it was. */
export function fitted(width: number, height: number, longest = LONGEST) {
  const scale = Math.min(1, longest / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

async function readPicture(file: File) {
  if (file.size > LARGEST_FILE)
    throw new Error("Choose a picture of up to 30 MB.")
  return createImageBitmap(file).catch(() => {
    throw new Error("This file could not be read as a picture.")
  })
}

/** A small square from the middle, as a data URL to keep with a record. */
export async function thumbnail(file: File) {
  const bitmap = await readPicture(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 128
  const context = canvas.getContext("2d")!
  // JPEG has no transparency; without this, clear areas turn black.
  context.fillStyle = "#fff"
  context.fillRect(0, 0, 128, 128)
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    128,
    128
  )
  bitmap.close()
  return canvas.toDataURL("image/jpeg", 0.85)
}

/**
 * The picture as WebP, made small enough to keep and quick to show. Safari
 * cannot write WebP, and answers with another type; there it becomes JPEG.
 */
export async function toWebp(
  file: File,
  limit = BACKGROUND_BYTES
): Promise<Blob> {
  const bitmap = await readPicture(file)
  try {
    const canvas = document.createElement("canvas")
    for (const longest of [LONGEST, 1440, 1080]) {
      Object.assign(canvas, fitted(bitmap.width, bitmap.height, longest))
      const context = canvas.getContext("2d")
      if (!context) break
      // JPEG has no transparency; without this, clear areas turn black.
      context.fillStyle = "#fff"
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.imageSmoothingQuality = "high"
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      for (const quality of [0.8, 0.65, 0.5]) {
        let made = await encode(canvas, "image/webp", quality)
        if (made?.type !== "image/webp")
          made = await encode(canvas, "image/jpeg", quality)
        if (made && made.size <= limit) return made
      }
    }
  } finally {
    bitmap.close()
  }
  throw new Error("This picture could not be made small enough.")
}
