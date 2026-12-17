import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { ACTIONS } from '../src/actions.js';
import { SCENE_TRIGGER_KEYS, resetState } from '../src/devices/index.js';
import { refreshGenerators } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { DETAILS, LIST, fakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

// Answer the MobileLink endpoints from memory.
function withFetch(body, run) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    status: 200,
    ok: true,
    json: async () => (String(url).includes('/list') ? body : DETAILS[101]),
  });
  return run().finally(() => {
    globalThis.fetch = original;
  });
}

const config = normalizeConfig({ session_cookie: 'a=b' });

test('refresh_generators returns the declared outputs', async () => {
  resetState();
  const gladys = createFakeGladys();
  const ack = await withFetch(LIST, () =>
    SCENE_ACTIONS.refresh_generators(gladys, { fields: {}, config }),
  );
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key).sort();
  assert.deepEqual(Object.keys(ack).sort(), declared);
  assert.equal(ack.count, 1);
});

test('test_connection says how many generators it found, or that the cookie is bad', async () => {
  const gladys = createFakeGladys();
  const ok = await withFetch(LIST, () => ACTIONS.test_connection(gladys, { config }));
  assert.match(ok.en, /1 generator/);
  const noCookie = await ACTIONS.test_connection(gladys, { config: normalizeConfig() });
  assert.match(noCookie.en, /cookie/);
});

test('the data of every trigger only carries declared keys', async () => {
  resetState();
  const gladys = createFakeGladys();
  const client = (o) =>
    fakeClient({ list: [{ ...LIST[0], ...o }], details: { 101: { ...DETAILS[101], ...o } } });
  await refreshGenerators(gladys, client({}));
  await refreshGenerators(gladys, client({ apparatusStatus: 4, showWarning: true }));
  await refreshGenerators(gladys, client({ apparatusStatus: 6, isConnected: false }));
  const fired = new Set(gladys.fake.sceneEvents.map((e) => e.key));
  assert.deepEqual([...fired].sort(), [...SCENE_TRIGGER_KEYS].sort());
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${key}.${k} undeclared`);
  }
});
