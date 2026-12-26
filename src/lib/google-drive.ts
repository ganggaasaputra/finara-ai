// Koneksi ke Google Drive lewat OAuth 2.0 dan REST biasa (fetch), tanpa library tambahan.
//
// Scope drive.file: aplikasi hanya bisa membuka file yang ia buat sendiri, bukan seluruh isi Drive pengguna.
// Perlu GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET (Google Cloud Console > Credentials > OAuth client ID, tipe Web).
// Redirect URI yang harus didaftarkan: <alamat aplikasi>/api/drive/callback
// Google Drive API juga harus diaktifkan di project yang sama (APIs & Services > Library).

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const REVOKE_URL = "https://oauth2.googleapis.com/revoke";
const USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const UPLOAD_URL = "https://www.googleapis.com/upload/drive/v3/files";
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const SCOPES = `${DRIVE_SCOPE} openid email`;

const BACKUP_FILE_NAME = "finara-backup.json";

export function driveConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

const driveRedirectUri = (origin: string) => `${origin}/api/drive/callback`;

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

/**
 * Kenapa permintaan ke Google gagal.
 * - expired: izinnya sudah dicabut di akun Google.
 * - noPermission: akses Drive tidak dicentang saat menyambungkan.
 * - apiDisabled: Google Drive API belum aktif di Google Cloud.
 * - unavailable: gangguan lain, cukup dicoba lagi.
 */
export type DriveProblem = "expired" | "noPermission" | "apiDisabled" | "storageFull" | "notFound" | "unavailable";

type Failed = { ok: false; problem: DriveProblem };

const failed = (problem: DriveProblem): Failed => ({ ok: false, problem });

/** Alasan penolakan dari Drive yang perlu ditangani pengguna. Google menulisnya di `errors`, `details`, atau keduanya. */
const REFUSALS = new Map<string, DriveProblem>([
  ["accessNotConfigured", "apiDisabled"],
  ["SERVICE_DISABLED", "apiDisabled"],
  ["insufficientPermissions", "noPermission"],
  ["ACCESS_TOKEN_SCOPE_INSUFFICIENT", "noPermission"],
  ["storageQuotaExceeded", "storageFull"],
]);

type RefusalBody = { error?: { errors?: { reason?: string }[]; details?: { reason?: string }[] } };

/** Baca alasan Drive menolak. Alasannya ikut dicatat, karena kode seperti 403 saja bisa berarti banyak hal. */
async function refused(res: Response): Promise<Failed> {
  const body = (await res.json().catch(() => null)) as RefusalBody | null;
  const reasons = [...(body?.error?.errors ?? []), ...(body?.error?.details ?? [])].flatMap((e) => e.reason ?? []);
  console.error("Google Drive refused", res.status, reasons.join(", "));
  return failed(reasons.map((reason) => REFUSALS.get(reason)).find(Boolean) ?? "unavailable");
}

function unreachable(e: unknown): Failed {
  console.error("Google Drive unreachable", e);
  return failed("unavailable");
}

type TokenResponse = { access_token?: string; refresh_token?: string; scope?: string; error?: string };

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

/**
 * Di halaman izin Google, akses Drive punya kotak centang sendiri. Tanpa dicentang pun pengguna bisa lanjut dan token
 * tetap diberikan, tapi Drive akan menolak semua permintaan. Tanpa `scope` di jawaban, artinya semua izin diberikan.
 */
const grantsDrive = ({ scope }: TokenResponse) => !scope || scope.split(" ").includes(DRIVE_SCOPE);

type TokensResult = { ok: true; accessToken: string; refreshToken: string } | Failed;

/** Tukar kode dari Google dengan token. Gagal juga bila refresh token atau izin Drive tidak diberikan. */
export async function exchangeCode(code: string, origin: string): Promise<TokensResult> {
  const res = await tokenRequest({ code, grant_type: "authorization_code", redirect_uri: driveRedirectUri(origin) });
  if (!res.access_token || !res.refresh_token) return failed("unavailable");
  if (!grantsDrive(res)) return failed("noPermission");
  return { ok: true, accessToken: res.access_token, refreshToken: res.refresh_token };
}

type AccessResult = { ok: true; accessToken: string } | Failed;

/** Access token baru dari refresh token. */
export async function refreshAccessToken(refreshToken: string): Promise<AccessResult> {
  const res = await tokenRequest({ refresh_token: refreshToken, grant_type: "refresh_token" });
  if (!res.access_token) return failed(res.error === "invalid_grant" ? "expired" : "unavailable");
  if (!grantsDrive(res)) return failed("noPermission");
  return { ok: true, accessToken: res.access_token };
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

type UploadResult = { ok: true; fileId: string } | Failed;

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
      if (res.status !== 404) return await refused(res);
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
    if (!res.ok) return await refused(res);
    const created = (await res.json()) as { id?: string };
    return created.id ? { ok: true, fileId: created.id } : failed("unavailable");
  } catch (e) {
    return unreachable(e);
  }
}

type FindResult = { ok: true; fileId: string | null } | Failed;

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
    if (!res.ok) return await refused(res);
    const data = (await res.json()) as { files?: { id?: string }[] };
    return { ok: true, fileId: data.files?.[0]?.id ?? null };
  } catch (e) {
    return unreachable(e);
  }
}

type DownloadResult = { ok: true; text: string } | Failed;

/** Batas ukuran file backup yang mau dibaca; file sebesar ini sudah jauh melebihi data pribadi biasa. */
const MAX_BACKUP_BYTES = 15 * 1024 * 1024;

/** Baca isi file backup yang tadi dibuat aplikasi. */
export async function downloadBackup(accessToken: string, fileId: string): Promise<DownloadResult> {
  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.status === 404) return failed("notFound");
    if (!res.ok) return await refused(res);
    if (Number(res.headers.get("content-length") ?? 0) > MAX_BACKUP_BYTES) return failed("unavailable");
    const text = await res.text();
    return text.length > MAX_BACKUP_BYTES ? failed("unavailable") : { ok: true, text };
  } catch (e) {
    return unreachable(e);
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
