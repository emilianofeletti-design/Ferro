import type { Language } from '../i18n/translations';

export const APP_VERSION = '1.0.0';

export interface GitHubReleaseUpdate {
  latestVersion: string;
  currentVersion: string;
  hasUpdate: boolean;
  releaseName: string;
  releaseNotes: string;
  releaseUrl: string;
  apkDownloadUrl: string | null;
  apkFileName: string | null;
  apkSizeBytes: number | null;
  publishedAt: string | null;
}

const UPDATER_MESSAGES: Record<
  Language,
  {
    invalidRepo: string;
    offline: string;
    notFound: (slug: string) => string;
    rateLimited: string;
    httpError: (status: number) => string;
    timeout: string;
    networkError: string;
    defaultNotes: string;
  }
> = {
  it: {
    invalidRepo: 'Inserisci un repository GitHub valido nel formato "utente/nome-repo".',
    offline: 'Sei offline. Collega internet per verificare nuovi APK su GitHub.',
    notFound: (slug) =>
      `Nessuna release trovata su github.com/${slug}. Crea un tag (es. v1.0.0) o avvia il workflow GitHub Actions.`,
    rateLimited: 'Limite richieste API GitHub raggiunto (HTTP 403). Riprova tra qualche minuto.',
    httpError: (status) => `Errore API GitHub (HTTP ${status}). Riprova più tardi.`,
    timeout: 'Timeout connessione verso GitHub. Verifica la rete e riprova.',
    networkError: 'Impossibile contattare GitHub. Controlla la connessione internet.',
    defaultNotes: 'Nuova versione disponibile con miglioramenti e correzioni.',
  },
  en: {
    invalidRepo: 'Enter a valid GitHub repository in the format "owner/repo-name".',
    offline: 'You are offline. Connect to the internet to check for new APKs on GitHub.',
    notFound: (slug) =>
      `No release found on github.com/${slug}. Create a tag (e.g. v1.0.0) or run the GitHub Actions workflow.`,
    rateLimited: 'GitHub API rate limit reached (HTTP 403). Try again in a few minutes.',
    httpError: (status) => `GitHub API error (HTTP ${status}). Please try again later.`,
    timeout: 'Connection to GitHub timed out. Check your network and retry.',
    networkError: 'Unable to reach GitHub. Please check your internet connection.',
    defaultNotes: 'New release available with improvements and fixes.',
  },
  es: {
    invalidRepo: 'Introduce un repositorio de GitHub válido con formato "usuario/nombre-repo".',
    offline: 'Estás sin conexión. Conéctate a internet para comprobar nuevos APK en GitHub.',
    notFound: (slug) =>
      `No se encontró ninguna release en github.com/${slug}. Crea un tag (ej. v1.0.0) o ejecuta GitHub Actions.`,
    rateLimited: 'Límite de API de GitHub alcanzado (HTTP 403). Inténtalo en unos minutos.',
    httpError: (status) => `Error de API de GitHub (HTTP ${status}). Inténtalo más tarde.`,
    timeout: 'Tiempo de espera agotado al conectar con GitHub. Revisa tu red y reintenta.',
    networkError: 'No se pudo conectar con GitHub. Verifica tu conexión a internet.',
    defaultNotes: 'Nueva versión disponible con mejoras y correcciones.',
  },
  fr: {
    invalidRepo: 'Saisissez un dépôt GitHub valide au format « utilisateur/nom-repo ».',
    offline: 'Vous êtes hors ligne. Connectez-vous à internet pour vérifier les APK sur GitHub.',
    notFound: (slug) =>
      `Aucune release trouvée sur github.com/${slug}. Créez un tag (ex. v1.0.0) ou lancez le workflow GitHub Actions.`,
    rateLimited: 'Limite API GitHub atteinte (HTTP 403). Réessayez dans quelques minutes.',
    httpError: (status) => `Erreur API GitHub (HTTP ${status}). Réessayez plus tard.`,
    timeout: 'Délai de connexion à GitHub dépassé. Vérifiez votre réseau et réessayez.',
    networkError: 'Impossible de joindre GitHub. Vérifiez votre connexion internet.',
    defaultNotes: 'Nouvelle version disponible avec améliorations et correctifs.',
  },
};

export function normalizeRepoSlug(input: string): string {
  const trimmed = (input || '').trim();
  const match = trimmed.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i);
  const raw = match ? match[1] : trimmed;
  return raw.replace(/\.git$/i, '').replace(/^\/+|\/+$/g, '');
}

/**
 * Semantic version comparison (e.g., "1.2.0" > "1.0.9", "1.0.0" > "1.0.0-beta.1").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const splitVer = (v: string) => {
    const clean = (v || '').trim().replace(/^v/i, '');
    const [core, pre = ''] = clean.split('-', 2);
    const nums = core.split('.').map((n) => parseInt(n, 10) || 0);
    return { nums, pre };
  };
  const pa = splitVer(a);
  const pb = splitVer(b);
  const len = Math.max(pa.nums.length, pb.nums.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa.nums[i] ?? 0;
    const vb = pb.nums[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  // Stable release > prerelease of same core version
  if (!pa.pre && pb.pre) return 1;
  if (pa.pre && !pb.pre) return -1;
  if (pa.pre && pb.pre) {
    if (pa.pre > pb.pre) return 1;
    if (pa.pre < pb.pre) return -1;
  }
  return 0;
}

interface GitHubAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  published_at?: string;
  assets?: GitHubAsset[];
}

export async function checkGitHubApkUpdate(
  repoInput: string,
  lang: Language = 'it',
  options?: { silent?: boolean }
): Promise<GitHubReleaseUpdate | null> {
  const msg = UPDATER_MESSAGES[lang] || UPDATER_MESSAGES.it;
  const slug = normalizeRepoSlug(repoInput);
  if (!slug || !/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(slug)) {
    throw new Error(msg.invalidRepo);
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(msg.offline);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  let res: Response;
  try {
    // Query /releases?per_page=1 instead of /releases/latest:
    // GitHub returns HTTP 200 [] when no releases exist yet (avoiding noisy 404 console errors).
    res = await fetch(`https://api.github.com/repos/${slug}/releases?per_page=1`, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(msg.timeout);
    }
    throw new Error(msg.networkError);
  } finally {
    clearTimeout(timeoutId);
  }

  if (res.status === 404) {
    if (options?.silent) return null;
    throw new Error(msg.notFound(slug));
  }
  if (res.status === 403 || res.status === 429) {
    throw new Error(msg.rateLimited);
  }
  if (!res.ok) {
    throw new Error(msg.httpError(res.status));
  }

  const list = (await res.json()) as GitHubReleaseResponse[];
  const data = Array.isArray(list) ? list[0] : undefined;
  if (!data) {
    if (options?.silent) return null;
    throw new Error(msg.notFound(slug));
  }

  const rawTag = data.tag_name || APP_VERSION;
  const latestVersion = rawTag.replace(/^v/i, '');
  const apkAsset =
    (data.assets || []).find((a) => a.name.toLowerCase().endsWith('.apk')) || null;

  return {
    latestVersion,
    currentVersion: APP_VERSION,
    hasUpdate: compareSemver(latestVersion, APP_VERSION) > 0,
    releaseName: data.name || `Release ${rawTag}`,
    releaseNotes: data.body || msg.defaultNotes,
    releaseUrl: data.html_url || `https://github.com/${slug}/releases`,
    apkDownloadUrl: apkAsset?.browser_download_url || null,
    apkFileName: apkAsset?.name || null,
    apkSizeBytes: apkAsset?.size ?? null,
    publishedAt: data.published_at || null,
  };
}
