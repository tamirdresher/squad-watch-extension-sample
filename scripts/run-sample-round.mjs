import { readFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getWatchConfig, loadSampleCapabilities } from './capability-contract.mjs';

const teamRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const config = JSON.parse(await readFile(join(teamRoot, '.squad', 'config.json'), 'utf8'));
const { capabilities: enabledConfig } = getWatchConfig(config);
const { loaded, skipped } = await loadSampleCapabilities(teamRoot);
const phases = ['pre-scan', 'post-triage', 'post-execute', 'housekeeping'];
const results = [];

await rm(join(teamRoot, 'output'), { recursive: true, force: true });
await rm(join(teamRoot, '.squad', 'state'), { recursive: true, force: true });

console.log('Customer Success Squad watch-extension demo');
console.log('===========================================');
console.log(`Loaded files: ${loaded.map(item => item.filename).join(', ')}`);
for (const item of skipped) {
  console.log(`Skipped: ${item.filename} — ${item.reason}`);
}
console.log('');

for (const phase of phases) {
  console.log(`## Phase: ${phase}`);
  for (const { capability } of loaded.filter(item => item.capability.phase === phase).map(item => item)) {
    const rawConfig = enabledConfig[capability.name];
    if (!rawConfig) {
      console.log(`- ${capability.name}: disabled`);
      continue;
    }

    const context = {
      teamRoot,
      adapter: { type: 'sample' },
      round: 1,
      roster: [],
      config: typeof rawConfig === 'object' ? rawConfig : { enabled: Boolean(rawConfig) },
      verbose: false,
    };

    const preflight = await capability.preflight(context);
    if (!preflight.ok) {
      console.log(`- ${capability.name}: skipped (${preflight.reason})`);
      results.push({ name: capability.name, phase, skipped: true, reason: preflight.reason });
      continue;
    }

    const result = await capability.execute(context);
    console.log(`- ${capability.name}: ${result.summary}`);
    results.push({ name: capability.name, phase, ...result });
  }
  console.log('');
}

console.log('Round result data');
console.log(JSON.stringify(results, null, 2));
