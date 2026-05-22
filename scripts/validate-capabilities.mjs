import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getWatchConfig, loadSampleCapabilities, validPhases } from './capability-contract.mjs';

const teamRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const config = JSON.parse(await readFile(join(teamRoot, '.squad', 'config.json'), 'utf8'));
const { capabilities: enabledConfig } = getWatchConfig(config);
const { loaded, skipped } = await loadSampleCapabilities(teamRoot);

assert.deepEqual(
  loaded.map(item => item.filename),
  [
    '01-account-health-gate.js',
    '02-ticket-intake-router.js',
    '03-customer-follow-up-drafts.js',
    '04-renewal-risk-digest.js',
    '05-optional-crm-sync.js',
  ],
  'capabilities should load in sorted filename order, excluding built-in conflicts',
);

assert.equal(
  skipped.some(item => item.filename === '00-built-in-conflict-demo.js' && item.reason.includes('built-in')),
  true,
  'built-in capability name conflicts should be skipped',
);

for (const { capability } of loaded) {
  assert.equal(typeof capability.name, 'string');
  assert.equal(typeof capability.description, 'string');
  assert.equal(['boolean', 'object'].includes(capability.configShape), true);
  assert.equal(Array.isArray(capability.requires), true);
  assert.equal(validPhases.includes(capability.phase), true);
  assert.equal(typeof capability.preflight, 'function');
  assert.equal(typeof capability.execute, 'function');
  assert.notEqual(enabledConfig[capability.name], undefined, `${capability.name} should be enabled in .squad/config.json`);
}

const contextBase = {
  teamRoot,
  adapter: { type: 'sample' },
  round: 1,
  roster: [],
  agentCmd: undefined,
  copilotFlags: undefined,
  verbose: false,
};

const preflightResults = new Map();
for (const { capability } of loaded) {
  const rawConfig = enabledConfig[capability.name];
  const context = {
    ...contextBase,
    config: typeof rawConfig === 'object' ? rawConfig : { enabled: Boolean(rawConfig) },
  };
  preflightResults.set(capability.name, await capability.preflight(context));
}

assert.equal(preflightResults.get('account-health-gate').ok, true);
assert.equal(preflightResults.get('ticket-intake-router').ok, true);
assert.equal(preflightResults.get('customer-follow-up-drafts').ok, true);
assert.equal(preflightResults.get('renewal-risk-digest').ok, true);
assert.equal(preflightResults.get('optional-crm-sync').ok, false);
assert.match(preflightResults.get('optional-crm-sync').reason, /CUSTOMER_SUCCESS_CRM_WEBHOOK/);

console.log('Validation passed.');
console.log(`Loaded: ${loaded.map(item => item.capability.name).join(', ')}`);
console.log(`Skipped: ${skipped.map(item => `${item.filename} (${item.reason})`).join(', ')}`);
