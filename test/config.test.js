import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig applies the defaults and forces the types', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  const cfg = normalizeConfig({ poll_frequency: '120', session_cookie: '  a=b ' });
  assert.equal(cfg.poll_frequency, 120);
  assert.equal(cfg.session_cookie, 'a=b');
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});
