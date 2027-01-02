/** Largest file the API accepts, for a chat message or a task. */
export const FILE_LIMIT = 2 * 1024 * 1024

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? Math.max(1, Math.round(bytes / 1024)) + " KB"
    : (bytes / (1024 * 1024)).toFixed(1) + " MB"

/** False for an empty file too, which the API refuses. */
export const fileFits = (file: File) => file.size > 0 && file.size <= FILE_LIMIT

export function readDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("Could not read the file."))
    reader.readAsDataURL(file)
  })
}
/** The base64 after the "data:...," prefix. */
export const base64Of = (dataUrl: string) =>
  dataUrl.slice(dataUrl.indexOf(",") + 1)
