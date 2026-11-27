/**
 * Calculates the SHA-256 hash of a File locally in the browser using the Web Crypto API.
 * The file never leaves the user's device.
 *
 * @param {File} file
 * @returns {Promise<string>} 0x-prefixed 64-character lowercase hexadecimal SHA-256 digest
 */
export async function computeFileSha256(file) {
  if (!file) {
    throw new Error("No file selected.");
  }

  if (!window.crypto || !window.crypto.subtle) {
    throw new Error(
      "Web Crypto API is unavailable in this browser context. Use a modern browser over localhost or HTTPS."
    );
  }

  const buffer = await file.arrayBuffer();
  const digestBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
  const hashBytes = Array.from(new Uint8Array(digestBuffer));
  const hex = hashBytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");

  return `0x${hex}`;
}

/**
 * Formats a byte count into a human-readable file size.
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (typeof bytes !== "number" || Number.isNaN(bytes) || bytes < 0) {
    return "0 B";
  }
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
