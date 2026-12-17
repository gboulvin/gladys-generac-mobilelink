import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import {
  createPoller,
  discoverDevices,
  getSnapshots,
  refreshGenerators,
  resetState,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { DETAILS, LIST, fakeClient } from './helpers.js';

const client = (overrides = {}) =>
  fakeClient({
    list: [{ ...LIST[0], ...overrides }],
    details: { 101: { ...DETAILS[101], ...overrides } },
  });

test('Gladys accepts the discovery payload, features carry every column', async () => {
  resetState();
  const gladys = createFakeGladys();
  const devices = await discoverDevices(gladys, client());
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    const where = feature.name;
    assert.ok(feature.name, `${where}: name`);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), `${where}: range`);
    assert.ok(feature.min <= feature.max, `${where}: min <= max`);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
  assert.equal(devices[0].params[0].value, '101');
});

test('the external id is built from the apparatus id, not the name', async () => {
  resetState();
  const gladys = createFakeGladys();
  const [a] = await discoverDevices(gladys, client());
  const [b] = await discoverDevices(gladys, client({ name: 'Renamed' }));
  assert.equal(a.external_id, b.external_id);
});

test('a refresh publishes the states, skipping the unknown values', async () => {
  resetState();
  const gladys = createFakeGladys();
  await refreshGenerators(gladys, fakeClient({ list: LIST, details: {} }));
  assert.equal(gladys.fake.states.length, 4, 'no run hours, no battery');
  await refreshGenerators(gladys, client());
  assert.ok(gladys.fake.states.some((s) => s.state === 123.5));
  assert.ok(gladys.fake.states.some((s) => s.text === 'ready'));
});

test('the first read fires no event, later changes fire one per transition', async () => {
  resetState();
  const gladys = createFakeGladys();
  await refreshGenerators(gladys, client());
  assert.equal(gladys.fake.sceneEvents.length, 0);

  await refreshGenerators(gladys, client({ apparatusStatus: 2, showWarning: true }));
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys, ['generator_status_changed', 'generator_alert']);
  assert.equal(gladys.fake.sceneEvents[0].data.status, 'running');
  assert.equal(gladys.fake.sceneEvents[1].data.kind, 'warning');

  await refreshGenerators(gladys, client({ apparatusStatus: 2, showWarning: true }));
  assert.equal(gladys.fake.sceneEvents.length, 2, 'unchanged read, no event');

  await refreshGenerators(gladys, client({ apparatusStatus: 6, isConnected: false }));
  assert.ok(gladys.fake.sceneEvents.some((e) => e.data.state === 'offline'));
});

test('event data only carries primitives', async () => {
  resetState();
  const gladys = createFakeGladys();
  await refreshGenerators(gladys, client());
  await refreshGenerators(gladys, client({ apparatusStatus: 4, showWarning: true }));
  for (const { data } of gladys.fake.sceneEvents) {
    for (const value of Object.values(data)) assert.notEqual(typeof value, 'object');
  }
  assert.equal(getSnapshots().length, 1);
});

test('the poller honours the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  resetState();
  const gladys = createFakeGladys();
  const device = { external_id: 'x' };
  const cfg = normalizeConfig({ session_cookie: 'a=b', poll_frequency: 300 });
  let reads = 0;
  const fetchImpl = async (url) => {
    reads += 1;
    const body = url.includes('/list') ? LIST : DETAILS[101];
    return { status: 200, ok: true, json: async () => body };
  };
  const poll = createPoller(fetchImpl);
  assert.equal(await poll(gladys, device, cfg), true);
  for (let i = 1; i < 5; i += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await poll(gladys, device, cfg), false, `minute ${i} is skipped`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await poll(gladys, device, cfg), true);
  assert.equal(reads, 4, 'two reads of list + details');
});
