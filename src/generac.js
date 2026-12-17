// -----------------------------------------------------------------------------
// Client of the Generac MobileLink cloud (https://app.mobilelinkgen.com).
//
// MobileLink has no public API and no local one: like the Home Assistant
// integration this one reproduces (binarydev/ha-generac), it reads the same
// JSON endpoints the MobileLink web app uses, with the session cookie of a
// signed-in browser. The login itself goes through an interactive identity
// provider, so the user pastes the cookie in the configuration.
//
// Everything here is pure: `fetch` is injectable so the tests never touch the
// network, and the cookie is never logged.
// -----------------------------------------------------------------------------

export const BASE_URL = 'https://app.mobilelinkgen.com/api';

// Status codes of `apparatusStatus` (same meaning as in ha-generac).
export const STATUS = {
  READY: 'ready',
  RUNNING: 'running',
  EXERCISING: 'exercising',
  WARNING: 'warning',
  STOPPED: 'stopped',
  COMMUNICATION_ISSUE: 'communication_issue',
  UNKNOWN: 'unknown',
};

const STATUS_BY_CODE = {
  1: STATUS.READY,
  2: STATUS.RUNNING,
  3: STATUS.EXERCISING,
  4: STATUS.WARNING,
  5: STATUS.STOPPED,
  6: STATUS.COMMUNICATION_ISSUE,
};

// Alert levels published on the `alert` feature.
export const ALERT = { NONE: 0, MAINTENANCE: 1, WARNING: 2 };

export class GeneracAuthError extends Error {
  constructor(message = 'The MobileLink session expired: paste a fresh cookie.') {
    super(message);
    this.name = 'GeneracAuthError';
  }
}

export function createClient({ cookie, fetchImpl = fetch } = {}) {
  async function get(path) {
    if (!cookie) {
      throw new GeneracAuthError('No MobileLink session cookie configured.');
    }
    const response = await fetchImpl(`${BASE_URL}${path}`, {
      headers: { Cookie: cookie, Accept: 'application/json' },
      redirect: 'manual',
      signal: AbortSignal.timeout(20_000),
    });
    // An expired session answers 401/403, or redirects to the login page.
    if ([401, 403].includes(response.status) || (response.status >= 300 && response.status < 400)) {
      throw new GeneracAuthError();
    }
    if (!response.ok) {
      throw new Error(`MobileLink answered HTTP ${response.status}`);
    }
    return response.json();
  }
  return {
    listApparatus: () => get('/v2/Apparatus/list'),
    getDetails: (id) => get(`/v1/Apparatus/details/${encodeURIComponent(id)}`),
  };
}

function statusOf(raw) {
  if (typeof raw === 'number') {
    return STATUS_BY_CODE[raw] ?? STATUS.UNKNOWN;
  }
  const text = String(raw ?? '')
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return Object.values(STATUS).includes(text) ? text : STATUS.UNKNOWN;
}

// Properties come as [{ name, value }]: find one by a case-insensitive pattern
// and read its leading number ("12.4 V" -> 12.4).
function numericProperty(details, pattern) {
  const property = (details?.properties ?? []).find((p) => pattern.test(String(p?.name ?? '')));
  const value = parseFloat(String(property?.value ?? '').replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/**
 * Turn a list entry (+ optional details) into the shape the rest of the code
 * uses. Missing values stay `null`: nothing is published for them.
 */
export function normalizeApparatus(entry, details = null) {
  const id = String(entry.apparatusId ?? entry.id);
  const connected = Boolean(details?.isConnected ?? entry.isConnected);
  let status = statusOf(details?.apparatusStatus ?? entry.apparatusStatus);
  if (!connected && status === STATUS.UNKNOWN) {
    status = STATUS.COMMUNICATION_ISSUE;
  }
  const maintenance = Boolean(entry.hasMaintenanceAlert ?? details?.hasMaintenanceAlert);
  const warning = Boolean(entry.showWarning ?? details?.showWarning) || status === STATUS.WARNING;
  return {
    id,
    name: String(entry.name ?? `Generator ${id}`),
    serial: entry.serialNumber ? String(entry.serialNumber) : null,
    connected,
    status,
    running: status === STATUS.RUNNING || status === STATUS.EXERCISING,
    alert: warning ? ALERT.WARNING : maintenance ? ALERT.MAINTENANCE : ALERT.NONE,
    runHours: numericProperty(details, /run\s*hours|total\s*runtime/i),
    batteryVoltage: numericProperty(details, /battery/i),
  };
}

/**
 * Read every generator of the account (list + one details call each; a
 * failing details call degrades that generator to the list data only).
 */
export async function fetchGenerators(client) {
  const entries = await client.listApparatus();
  return Promise.all(
    (Array.isArray(entries) ? entries : []).map(async (entry) => {
      let details = null;
      try {
        details = await client.getDetails(entry.apparatusId ?? entry.id);
      } catch (err) {
        if (err instanceof GeneracAuthError) throw err;
      }
      return normalizeApparatus(entry, details);
    }),
  );
}
