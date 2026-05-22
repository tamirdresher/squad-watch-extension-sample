import { existsSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const requiredFields = [
  'name',
  'description',
  'configShape',
  'requires',
  'phase',
  'preflight',
  'execute',
];

export const validPhases = ['pre-scan', 'post-triage', 'post-execute', 'housekeeping'];

export const builtInCapabilityNames = new Set([
  'board',
  'cleanup',
  'decision-hygiene',
  'execute',
  'fleet-dispatch',
  'monitor-email',
  'monitor-teams',
  'retro',
  'self-pull',
  'two-pass',
  'wave-dispatch',
]);

export async function loadSampleCapabilities(teamRoot) {
  const capDir = join(teamRoot, '.squad', 'capabilities');
  const loaded = [];
  const skipped = [];

  if (!existsSync(capDir)) {
    return { loaded, skipped };
  }

  const entries = await readdir(capDir);
  const jsFiles = entries.filter(file => file.endsWith('.js')).sort();

  for (const filename of jsFiles) {
    const filePath = join(capDir, filename);
    try {
      const mod = await import(`${pathToFileURL(filePath).href}?v=${Date.now()}`);
      let capability = mod.default ?? mod;

      if (typeof capability === 'function') {
        capability = new capability();
      }

      const missing = requiredFields.filter(field => !(field in capability));
      if (missing.length > 0) {
        skipped.push({ filename, reason: `missing fields: ${missing.join(', ')}` });
        continue;
      }

      if (typeof capability.preflight !== 'function' || typeof capability.execute !== 'function') {
        skipped.push({ filename, reason: 'preflight and execute must be functions' });
        continue;
      }

      if (!validPhases.includes(capability.phase)) {
        skipped.push({ filename, reason: `invalid phase: ${capability.phase}` });
        continue;
      }

      if (builtInCapabilityNames.has(capability.name)) {
        skipped.push({ filename, name: capability.name, reason: 'conflicts with built-in capability' });
        continue;
      }

      loaded.push({ filename, capability });
    } catch (error) {
      skipped.push({ filename, reason: error instanceof Error ? error.message : String(error) });
    }
  }

  return { loaded, skipped };
}

export function getWatchConfig(projectConfig) {
  const watch = projectConfig.watch ?? {};
  const reserved = new Set([
    'interval',
    'execute',
    'maxConcurrent',
    'timeout',
    'copilotFlags',
    'agentCmd',
    'verbose',
    'dispatchMode',
    'logFile',
    'authUser',
    'notifyLevel',
    'overnightStart',
    'overnightEnd',
    'sentinelFile',
    'stateBackend',
  ]);

  const capabilities = {};
  for (const [key, value] of Object.entries(watch)) {
    if (reserved.has(key)) continue;
    if (typeof value === 'boolean' || (value && typeof value === 'object' && !Array.isArray(value))) {
      capabilities[key] = value;
    }
  }

  return { watch, capabilities };
}
