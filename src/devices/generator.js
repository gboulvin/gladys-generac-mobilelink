// -----------------------------------------------------------------------------
// Device type: GENERATOR (one per MobileLink apparatus).
// Read-only sensors refreshed by polling the Generac cloud; the changes seen
// between two reads also fire the scene triggers (see `detectEvents`).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { ALERT } from '../generac.js';

export const DEVICE_TYPE = 'generator';
// Name of the device param holding the MobileLink apparatus id.
export const PARAM_APPARATUS_ID = 'apparatus_id';

// Feature keys: stored by Gladys, never renamed.
export const FEATURE = {
  STATUS: 'status',
  RUNNING: 'running',
  CONNECTED: 'connected',
  ALERT: 'alert',
  RUN_HOURS: 'run_hours',
  BATTERY_VOLTAGE: 'battery_voltage',
};

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const TRIGGERS = {
  STATUS_CHANGED: 'generator_status_changed',
  ALERT: 'generator_alert',
  CONNECTION: 'generator_connection',
};
export const SCENE_TRIGGER_KEYS = Object.values(TRIGGERS);

// The platform id is the MobileLink apparatus id, never the display name.
export function externalIdsOf(gladys, generator) {
  return gladys.externalIds(DEVICE_TYPE, generator.id);
}

export function buildDevice(gladys, generator) {
  const ids = externalIdsOf(gladys, generator);
  const sensor = (key, name, category, type, extra) => ({
    name,
    external_id: ids.feature(key),
    category,
    type,
    min: 0,
    max: 1,
    read_only: true,
    has_feedback: false,
    keep_history: true,
    ...extra,
  });
  return {
    name: generator.name,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    params: [{ name: PARAM_APPARATUS_ID, value: generator.id }],
    features: [
      sensor(
        FEATURE.STATUS,
        'Status',
        DEVICE_FEATURE_CATEGORIES.TEXT,
        DEVICE_FEATURE_TYPES.TEXT.TEXT,
        { min: 0, max: 0, keep_history: false },
      ),
      sensor(
        FEATURE.RUNNING,
        'Running',
        DEVICE_FEATURE_CATEGORIES.SWITCH,
        DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      ),
      sensor(
        FEATURE.CONNECTED,
        'Connected to the cloud',
        DEVICE_FEATURE_CATEGORIES.SWITCH,
        DEVICE_FEATURE_TYPES.SWITCH.BINARY,
      ),
      // 0 none, 1 maintenance alert, 2 warning.
      sensor(
        FEATURE.ALERT,
        'Alert level',
        DEVICE_FEATURE_CATEGORIES.RISK,
        DEVICE_FEATURE_TYPES.RISK.INTEGER,
        { max: 2 },
      ),
      sensor(
        FEATURE.RUN_HOURS,
        'Run hours',
        DEVICE_FEATURE_CATEGORIES.DURATION,
        DEVICE_FEATURE_TYPES.DURATION.DECIMAL,
        { unit: DEVICE_FEATURE_UNITS.HOURS, max: 1000000 },
      ),
      sensor(
        FEATURE.BATTERY_VOLTAGE,
        'Battery voltage',
        DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
        DEVICE_FEATURE_TYPES.ENERGY_SENSOR.VOLTAGE,
        { unit: DEVICE_FEATURE_UNITS.VOLT, max: 100 },
      ),
    ],
  };
}

/** The states to publish for a generator: a value the cloud lacks is skipped. */
export function buildStates(gladys, generator) {
  const ids = externalIdsOf(gladys, generator);
  const values = {
    [FEATURE.STATUS]: generator.status,
    [FEATURE.RUNNING]: generator.running ? 1 : 0,
    [FEATURE.CONNECTED]: generator.connected ? 1 : 0,
    [FEATURE.ALERT]: generator.alert,
    [FEATURE.RUN_HOURS]: generator.runHours,
    [FEATURE.BATTERY_VOLTAGE]: generator.batteryVoltage,
  };
  return Object.entries(values)
    .filter(([, state]) => state !== null && state !== undefined)
    .map(([key, value]) => ({
      device_feature_external_id: ids.feature(key),
      // A text feature carries `text`, every other one a numeric `state`.
      ...(typeof value === 'string' ? { text: value } : { state: value }),
    }));
}

/**
 * Scene events to fire between two reads. One event per TRANSITION, never one
 * per read: the core admits 300 events per minute. `data` only carries the
 * keys the triggers declare (`device` is the device external_id).
 */
export function detectEvents(gladys, previous, current) {
  const device = externalIdsOf(gladys, current).device;
  const events = [];
  if (previous.status !== current.status) {
    events.push([
      TRIGGERS.STATUS_CHANGED,
      { device, status: current.status, previous_status: previous.status, name: current.name },
    ]);
  }
  if (current.alert > ALERT.NONE && current.alert !== previous.alert) {
    events.push([
      TRIGGERS.ALERT,
      {
        device,
        kind: current.alert === ALERT.WARNING ? 'warning' : 'maintenance',
        name: current.name,
      },
    ]);
  }
  if (previous.connected !== current.connected) {
    events.push([
      TRIGGERS.CONNECTION,
      { device, state: current.connected ? 'online' : 'offline', name: current.name },
    ]);
  }
  return events;
}
