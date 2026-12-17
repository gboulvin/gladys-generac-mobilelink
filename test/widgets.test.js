import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { GENERATORS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { refreshGenerators, resetState } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { DETAILS, LIST, fakeClient } from './helpers.js';

const gladys = createFakeGladys();
const widget = WIDGETS[GENERATORS_WIDGET];

test('the empty content is valid and explains what to do', async () => {
  resetState();
  const content = await widget.get(gladys, { config: normalizeConfig() });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the content lists every generator and is valid', async () => {
  resetState();
  await refreshGenerators(gladys, fakeClient({ list: LIST, details: DETAILS }));
  const content = await widget.get(gladys, { config: normalizeConfig() });
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 1);
  assert.equal(status.items[0].label, 'Home generator');
});

test('the refresh button reads the cloud and answers a short toast', async () => {
  resetState();
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => ({
    status: 200,
    ok: true,
    json: async () => (String(url).includes('/list') ? LIST : DETAILS[101]),
  });
  try {
    const content = await widget.get(gladys, { config: normalizeConfig() });
    const { action } = content.components.find((c) => c.type === 'button');
    const message = await widget.action(gladys, {
      actionKey: action.key,
      params: action.params,
      config: normalizeConfig({ session_cookie: 'a=b' }),
    });
    assert.ok(message.en.length <= 200);
  } finally {
    globalThis.fetch = original;
  }
});

test('an unknown widget action fails', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config: normalizeConfig() }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
