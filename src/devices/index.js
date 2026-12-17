// -----------------------------------------------------------------------------
// Generator registry: discovery, refresh from the cloud, poll dispatch.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createClient, fetchGenerators } from '../generac.js';
import {
  PARAM_APPARATUS_ID,
  SCENE_TRIGGER_KEYS,
  buildDevice,
  buildStates,
  detectEvents,
  externalIdsOf,
} from './generator.js';

export { SCENE_TRIGGER_KEYS };

const logger = createLogger({ name: 'generators' });

// Last generators read, by apparatus id: the widget reads it, and the next
// read is compared to it to fire the scene triggers.
const snapshots = new Map();
let lastRefresh = -Infinity;

export const getSnapshots = () => [...snapshots.values()];

export function resetState() {
  snapshots.clear();
  lastRefresh = -Infinity;
}

export const clientFor = (config, fetchImpl) =>
  createClient({ cookie: config.session_cookie, fetchImpl });

/** Discovery payload: one device per generator of the account. */
export async function discoverDevices(gladys, client) {
  const generators = await fetchGenerators(client);
  for (const generator of generators) {
    if (!snapshots.has(generator.id)) snapshots.set(generator.id, generator);
  }
  return generators.map((generator) => buildDevice(gladys, generator));
}

/**
 * Read the cloud, publish the states, fire the triggers for what changed.
 * The first read of a generator only seeds the snapshot (no event: nothing
 * "happened"). Resolves the generators read.
 */
export async function refreshGenerators(gladys, client) {
  const generators = await fetchGenerators(client);
  const states = [];
  const events = [];
  for (const generator of generators) {
    const previous = snapshots.get(generator.id);
    if (previous) events.push(...detectEvents(gladys, previous, generator));
    snapshots.set(generator.id, generator);
    states.push(...buildStates(gladys, generator));
  }
  lastRefresh = Date.now();
  if (states.length > 0) await gladys.publishStates(states);
  for (const [key, data] of events) {
    try {
      await gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.error(`Scene event ${key} failed`, err);
    }
  }
  return generators;
}

// Several generators are polled within the same minute: one cloud read serves
// them all.
const SHARED_READ_MS = 30_000;

/**
 * Create the `onPoll` dispatcher, at the refresh interval the user chose
 * (`poll_frequency`, seconds; Gladys polls once a minute at most, slower
 * intervals skip polls). Resolves `true` when the cloud was read.
 */
export function createPoller(fetchImpl) {
  const lastReads = new Map();
  const tolerance = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
  return async function pollDevice(gladys, device, config) {
    const now = Date.now();
    const last = lastReads.get(device.external_id);
    if (last !== undefined && now - last < config.poll_frequency * 1000 - tolerance) {
      return false;
    }
    if (now - lastRefresh >= SHARED_READ_MS) {
      await refreshGenerators(gladys, clientFor(config, fetchImpl));
    }
    lastReads.set(device.external_id, now);
    return true;
  };
}

/** apparatus id of a Gladys device (its param, else the snapshots). */
export function apparatusIdOf(gladys, device) {
  const param = device.params?.find((p) => p.name === PARAM_APPARATUS_ID);
  if (param) return param.value;
  return getSnapshots().find((g) => externalIdsOf(gladys, g).device === device.external_id)?.id;
}
