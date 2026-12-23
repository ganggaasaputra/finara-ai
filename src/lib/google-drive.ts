// Koneksi ke Google Drive lewat OAuth 2.0 dan REST biasa (fetch), tanpa library tambahan.
//
// Scope drive.file: aplikasi hanya bisa membuka file yang ia buat sendiri, bukan seluruh isi Drive pengguna.
// Perlu GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET (Google Cloud Console > Credentials > OAuth client ID, tipe Web).
// Redirect URI yang harus didaftarkan: <alamat aplikasi>/api/drive/callback

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";
const SCOPES = "https://www.googleapis.com/auth/drive.file openid email";

export const BACKUP_FILE_NAME = "finara-backup.json";

export function driveConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export const driveRedirectUri = (origin: string) => `${origin}/api/drive/callback`;

export function driveAuthUrl(origin: string, state: string) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: driveRedirectUri(origin),
    response_type: "code",
    scope: SCOPES,
    // offline + consent: supaya Google memberi refresh token, yang dipakai untuk backup berikutnya.
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `${AUTH_URL}?${params}`;
}

type TokenResponse = { access_token?: string; refresh_token?: string; error?: string };

async function tokenRequest(body: Record<string, string>): Promise<TokenResponse> {
  try {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID ?? "",
        client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
        ...body,
      }),
    });
    return (await res.json().catch(() => ({}))) as TokenResponse;
  } catch {
    return { error: "network" };
  }
}

/** Tukar kode dari Google dengan token. Mengembalikan null bila gagal atau refresh token tidak diberikan. */
export async function exchangeCode(code: string, origin: string) {
  const res = await tokenRequest({ code, grant_type: "authorization_code", redirect_uri: driveRedirectUri(origin) });
  if (!res.access_token || !res.refresh_token) return null;
  return { accessToken: res.access_token, refreshToken: res.refresh_token };
}

export type AccessResult = { ok: true; accessToken: string } | { ok: false; revoked: boolean };

/** Access token baru dari refresh token. `revoked` true bila izinnya sudah dicabut di akun Google. */
export async function refreshAccessToken(refreshToken: string): Promise<AccessResult> {
  const res = await tokenRequest({ refresh_token: refreshToken, grant_type: "refresh_token" });
  if (res.access_token) return { ok: true, accessToken: res.access_token };
  return { ok: false, revoked: res.error === "invalid_grant" };
}

export async function googleEmail(accessToken: string): Promise<string | null> {
  try {
    const res = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
    const body = (await res.json().catch(() => null)) as { email?: string } | null;
    return body?.email ?? null;
  } catch {
    return null;
  }
}

/** Cabut izin di sisi Google. Tidak apa-apa bila gagal: sambungan di sini tetap dihapus. */
export async function revokeToken(token: string) {
  try {
    await fetch(`${REVOKE_URL}?${new URLSearchParams({ token })}`, { method: "POST" });
  } catch {
    // diabaikan
  }
}

export type UploadResult = { ok: true; fileId: string } | { ok: false; error: string };

/**
 * Simpan backup ke Drive. Bila `fileId` ada, file itu diperbarui di tempat; bila sudah dihapus pengguna dari Drive
 * (404), dibuat file baru.
 */
export async function uploadBackup(accessToken: string, fileId: string | null, json: string): Promise<UploadResult> {
  const auth = { Authorization: `Bearer ${accessToken}` };
  try {
    if (fileId) {
      const res = await fetch(`${UPLOAD_URL}/${encodeURIComponent(fileId)}?uploadType=media&fields=id`, {
        method: "PATCH",
        headers: { ...auth, "Content-Type": "application/json; charset=UTF-8" },
        body: json,
      });
      if (res.ok) return { ok: true, fileId };
      if (res.status !== 404) return { ok: false, error: `Drive ${res.status}` };
    }
    const boundary = `finara-${crypto.randomUUID()}`;
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify({ name: BACKUP_FILE_NAME, mimeType: "application/json" })}\r\n` +
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${json}\r\n--${boundary}--`;
    const res = await fetch(`${UPLOAD_URL}?uploadType=multipart&fields=id`, {
      method: "POST",
      headers: { ...auth, "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    });
    const created = (await res.json().catch(() => null)) as { id?: string } | null;
    if (res.ok && created?.id) return { ok: true, fileId: created.id };
    return { ok: false, error: `Drive ${res.status}` };
  } catch {
    return { ok: false, error: "network" };
  }
}

export type FindResult = { ok: true; fileId: string | null } | { ok: false };

/**
 * Cari file backup terbaru buatan aplikasi ini di Drive pengguna. Dipakai saat memulihkan setelah Drive
 * disambungkan ulang, ketika sambungan baru belum punya fileId. Scope drive.file membuat hanya file buatan
 * aplikasi ini yang terlihat. `fileId` null bila belum ada backup sama sekali.
 */
export async function findLatestBackup(accessToken: string): Promise<FindResult> {
  const query = new URLSearchParams({
    q: `name = '${BACKUP_FILE_NAME}' and trashed = false`,
    orderBy: "modifiedTime desc",
    pageSize: "1",
    fields: "files(id)",
  });
  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${query}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { files?: { id?: string }[] };
    return { ok: true, fileId: data.files?.[0]?.id ?? null };
  } catch {
    return { ok: false };
  }
}

export type DownloadResult = { ok: true; text: string } | { ok: false; notFound: boolean };

/** Batas ukuran file backup yang mau dibaca; file sebesar ini sudah jauh melebihi data pribadi biasa. */
const MAX_BACKUP_BYTES = 15 * 1024 * 1024;

/** Baca isi file backup yang tadi dibuat aplikasi. `notFound` true bila file sudah dihapus dari Drive. */
export async function downloadBackup(accessToken: string, fileId: string): Promise<DownloadResult> {
  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status === 404) return { ok: false, notFound: true };
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > MAX_BACKUP_BYTES) return { ok: false, notFound: false };
    const text = await res.text();
    return text.length > MAX_BACKUP_BYTES ? { ok: false, notFound: false } : { ok: true, text };
  } catch {
    return { ok: false, notFound: false };
  }
}

// --- Enkripsi refresh token di database -------------------------------------------------------------
// Kuncinya diturunkan dari GOOGLE_CLIENT_SECRET, jadi tidak perlu rahasia tambahan. Bila rahasia itu diganti,
// token lama tidak terbaca dan pengguna cukup menyambungkan Drive lagi.

async function aesKey() {
  const secret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`finara-drive:${secret}`));
  return crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["encrypt", "decrypt"]);
}

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function encryptToken(plain: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), new TextEncoder().encode(plain));
  return `${b64(iv)}.${b64(new Uint8Array(cipher))}`;
}

/** null bila tidak bisa dibuka (kunci berganti atau data rusak). */
export async function decryptToken(stored: string): Promise<string | null> {
  try {
    const [iv, data] = stored.split(".");
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await aesKey(), unb64(data));
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}
