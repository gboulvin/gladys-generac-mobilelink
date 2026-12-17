import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALERT,
  GeneracAuthError,
  STATUS,
  createClient,
  fetchGenerators,
  normalizeApparatus,
} from '../src/generac.js';
import { DETAILS, LIST, fakeClient } from './helpers.js';

test('normalizeApparatus reads status, alerts and runtime', () => {
  const generator = normalizeApparatus(LIST[0], DETAILS[101]);
  assert.equal(generator.id, '101');
  assert.equal(generator.status, STATUS.READY);
  assert.equal(generator.running, false);
  assert.equal(generator.alert, ALERT.NONE);
  assert.equal(generator.runHours, 123.5);
  assert.equal(generator.batteryVoltage, 12.8);
});

test('a running status, a warning and a maintenance alert are told apart', () => {
  assert.equal(normalizeApparatus({ ...LIST[0], apparatusStatus: 2 }).running, true);
  assert.equal(normalizeApparatus({ ...LIST[0], showWarning: true }).alert, ALERT.WARNING);
  assert.equal(
    normalizeApparatus({ ...LIST[0], hasMaintenanceAlert: true }).alert,
    ALERT.MAINTENANCE,
  );
});

test('missing properties stay null instead of becoming 0', () => {
  const generator = normalizeApparatus(LIST[0], { properties: [] });
  assert.equal(generator.runHours, null);
  assert.equal(generator.batteryVoltage, null);
});

test('a failing details call degrades to the list data', async () => {
  const client = fakeClient({ list: LIST, details: { 101: new Error('boom') } });
  const [generator] = await fetchGenerators(client);
  assert.equal(generator.name, 'Home generator');
  assert.equal(generator.runHours, null);
});

test('an expired session is reported as an auth error', async () => {
  const client = createClient({
    cookie: 'a=b',
    fetchImpl: async () => ({ status: 401, ok: false }),
  });
  await assert.rejects(client.listApparatus(), GeneracAuthError);
  await assert.rejects(createClient({ cookie: '' }).listApparatus(), GeneracAuthError);
});

test('the client sends the cookie to the MobileLink API', async () => {
  let seen;
  const client = createClient({
    cookie: 'a=b',
    fetchImpl: async (url, options) => {
      seen = { url, options };
      return { status: 200, ok: true, json: async () => [] };
    },
  });
  assert.deepEqual(await client.listApparatus(), []);
  assert.match(seen.url, /^https:\/\/app\.mobilelinkgen\.com\/api\/v2\/Apparatus\/list$/);
  assert.equal(seen.options.headers.Cookie, 'a=b');
});
