/** API publik rute/history Variants: murni, dipakai shell dan model sesi tanpa impor fitur. */
export const KUNCI_RIWAYAT_VARIAN = 'maestroVariants';

export function hashRoute(hash) {
  return typeof hash === 'string' && hash.startsWith('#') && hash.length > 1 ? hash.slice(1) : null;
}

export function isVariantRoute(path) {
  return typeof path === 'string' && /^\/(variants|review)(\/|$|[?#])/.test(path);
}

function bagian(path) {
  const sumber = typeof path === 'string' ? path : '';
  const posisiHash = sumber.indexOf('#');
  const tanpaHash = posisiHash < 0 ? sumber : sumber.slice(0, posisiHash);
  const hash = posisiHash < 0 ? '' : sumber.slice(posisiHash);
  const posisiQuery = tanpaHash.indexOf('?');
  return {
    pathname: posisiQuery < 0 ? tanpaHash : tanpaHash.slice(0, posisiQuery),
    search: posisiQuery < 0 ? '' : tanpaHash.slice(posisiQuery),
    hash,
  };
}

/** `/` adalah alias internal; URL browser yang kita tulis selalu memakai `/variants`. */
export function normalisasiRuteVarian(path) {
  if (typeof path !== 'string' || (!isVariantRoute(path) && path !== '/' && !path.startsWith('/?') && !path.startsWith('/#'))) return null;
  const { pathname, search, hash } = bagian(path);
  if (pathname === '/') return `/variants${search}${hash}`;
  // Hilangkan hanya slash penutup yang sah; slash ganda tetap menjadi NotFound.
  const rute = pathname.endsWith('/') && !pathname.endsWith('//') ? pathname.slice(0, -1) : pathname;
  return `${rute}${search}${hash}`;
}

/** Pencocokan terbatas; ID didekode tepat sekali dan input rusak tidak melempar. */
export function parseVariantRoute(path) {
  const sumber = typeof path === 'string' ? path : '';
  const lokasi = bagian(sumber);
  const pathname = lokasi.pathname.replace(/\/$/, '');
  const params = new URLSearchParams(lokasi.search);
  const dasar = { path: sumber, pathname: lokasi.pathname, search: lokasi.search, hash: lokasi.hash, params };
  const id = (nilai) => {
    try { return decodeURIComponent(nilai); } catch { return null; }
  };
  if (pathname === '' && lokasi.pathname === '/') return { ...dasar, kind: 'hub' };
  if (pathname === '/variants') return { ...dasar, kind: 'hub' };
  const setup = /^\/variants\/([^/]+)$/.exec(pathname);
  if (setup) {
    const nilai = id(setup[1]);
    return nilai ? { ...dasar, kind: 'setup', id: nilai } : { ...dasar, kind: 'notfound' };
  }
  const play = /^\/variants\/([^/]+)\/play$/.exec(pathname);
  if (play) {
    const nilai = id(play[1]);
    return nilai ? { ...dasar, kind: 'play', id: nilai } : { ...dasar, kind: 'notfound' };
  }
  if (pathname === '/review') return { ...dasar, kind: 'review' };
  const review = /^\/review\/([^/]+)$/.exec(pathname);
  if (review) {
    const nilai = id(review[1]);
    return nilai ? { ...dasar, kind: 'review', id: nilai } : { ...dasar, kind: 'notfound' };
  }
  return { ...dasar, kind: 'notfound' };
}

/** Href yang bisa disalin/dibuka di tab baru, tetap relatif terhadap base path Next. */
export function variantHref(path) {
  return `#${normalisasiRuteVarian(path) ?? path}`;
}

/** Klik biasa memakai callback; modifier/middle-click tetap membuka href asli. */
export function variantLinkClick(event, navigate) {
  if (!navigate || event.defaultPrevented || (event.button != null && event.button !== 0) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || (event.currentTarget?.target && event.currentTarget.target !== '_self')) return;
  event.preventDefault();
  navigate();
}

export function variantHistoryOwner(state) {
  const id = state && typeof state === 'object' ? state[KUNCI_RIWAYAT_VARIAN]?.tabId : undefined;
  return typeof id === 'string' && id ? id : null;
}

function stateDenganPemilik(state, tabId) {
  if (!tabId) {
    if (!state || typeof state !== 'object' || Array.isArray(state) || !Object.hasOwn(state, KUNCI_RIWAYAT_VARIAN)) return state;
    const berikut = { ...state };
    delete berikut[KUNCI_RIWAYAT_VARIAN];
    return berikut;
  }
  if (state && typeof state === 'object' && !Array.isArray(state)) {
    if (variantHistoryOwner(state) === tabId) return state;
    return { ...state, [KUNCI_RIWAYAT_VARIAN]: { tabId } };
  }
  return { ...(state == null ? {} : { maestroPreviousState: state }), [KUNCI_RIWAYAT_VARIAN]: { tabId } };
}

/** Mengembalikan apakah History API benar-benar dipanggil; state Next tidak ditimpa. */
export function writeVariantHash(path, replace = false, tabId) {
  if (typeof window === 'undefined' || !window.location || !window.history) return false;
  const lokasi = path ? normalisasiRuteVarian(path) ?? path : null;
  const hash = lokasi ? `#${lokasi}` : '';
  const state = window.history.state;
  const berikut = lokasi && tabId == null ? state : stateDenganPemilik(state, lokasi ? tabId : null);
  if (window.location.hash === hash && berikut === state) return false;
  const url = `${window.location.pathname}${window.location.search}${hash}`;
  if (replace || window.location.hash === hash) window.history.replaceState(berikut, '', url);
  else window.history.pushState(berikut, '', url);
  return true;
}

/** Satu kunci untuk popstate/hashchange; pemilik yang sudah ditutup tidak dihidupkan kembali. */
export function variantHistoryKey(path, state, aktifId) {
  return JSON.stringify([path ?? null, variantHistoryOwner(state), aktifId ?? null]);
}

export function variantHistoryTarget(path, state, daftar = [], aktifId) {
  if (!isVariantRoute(path)) return null;
  const pemilik = variantHistoryOwner(state);
  if (pemilik && !daftar.some((tab) => tab.id === pemilik)) return { tabId: aktifId, path: '/variants', stale: true };
  return { tabId: pemilik ?? aktifId, path: normalisasiRuteVarian(path), stale: false };
}
