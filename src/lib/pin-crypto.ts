// Kriptografi PIN dengan Web Crypto, jadi jalan di runtime mana pun.

const encode = (text: string) => new TextEncoder().encode(text);

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map((b) => parseInt(b, 16)));

export async function hashPin(pin: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encode(pin), "PBKDF2", false, ["deriveBits"]);
  // Jangan diubah: PIN yang sudah tersimpan di-hash dengan jumlah iterasi ini.
  const params = { name: "PBKDF2", hash: "SHA-256", salt: fromHex(salt), iterations: 100_000 };
  return toHex(new Uint8Array(await crypto.subtle.deriveBits(params, key, 256)));
}

// Kunci tanda tangan adalah hash PIN: hanya ada di server, dan ganti PIN membatalkan token lama.
const hmacKey = (secret: string) =>
  crypto.subtle.importKey("raw", encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

export async function signUnlock(pinHash: string, userId: string, expires: number) {
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(pinHash), encode(`${userId}.${expires}`));
  return `${expires}.${toHex(new Uint8Array(signature))}`;
}

export async function checkUnlock(token: string | undefined, pinHash: string, userId: string, now = Date.now()) {
  const [expires, signature] = (token ?? "").split(".");
  if (!signature || !(Number(expires) > now)) return false;
  return crypto.subtle.verify("HMAC", await hmacKey(pinHash), fromHex(signature), encode(`${userId}.${expires}`));
}
