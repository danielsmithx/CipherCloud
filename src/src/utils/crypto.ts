const encoder = new TextEncoder();
const decoder = new TextDecoder();

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function base64ToBuffer(value: string): ArrayBuffer {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function deriveKey(addressKey: string): Promise<CryptoKey> {
  const normalized = addressKey.toLowerCase();
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(normalized));
  return crypto.subtle.importKey("raw", digest, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptMessageWithAddress(message: string, addressKey: string): Promise<string> {
  const key = await deriveKey(addressKey);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipherBuffer = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(message));

  const combined = new Uint8Array(iv.byteLength + cipherBuffer.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(cipherBuffer), iv.byteLength);

  return bufferToBase64(combined.buffer);
}

export async function decryptMessageWithAddress(ciphertext: string, addressKey: string): Promise<string> {
  const key = await deriveKey(addressKey);
  const combined = new Uint8Array(base64ToBuffer(ciphertext));

  const iv = combined.slice(0, 12);
  const data = combined.slice(12);

  const clearBuffer = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
  return decoder.decode(clearBuffer);
}

export function formatTimestamp(timestamp: bigint | number | undefined): string {
  if (timestamp === undefined) return "";
  const date = new Date(Number(timestamp) * 1000);
  return date.toLocaleString();
}

export function shortenAddress(address?: string): string {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
