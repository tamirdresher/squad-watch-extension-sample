import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export default {
  name: 'account-health-gate',
  description: 'Checks account health before the watch round spends agent time.',
  configShape: 'boolean',
  requires: ['data/customer-success-board.json'],
  phase: 'pre-scan',

  async preflight(context) {
    try {
      await readFile(join(context.teamRoot, 'data', 'customer-success-board.json'), 'utf8');
      return { ok: true };
    } catch {
      return { ok: false, reason: 'data/customer-success-board.json is missing' };
    }
  },

  async execute(context) {
    const raw = await readFile(join(context.teamRoot, 'data', 'customer-success-board.json'), 'utf8');
    const board = JSON.parse(raw);
    const criticalAccounts = board.accounts.filter(account => account.health === 'red');
    const highestRisk = Math.max(...board.accounts.map(account => Number(account.riskScore ?? 0)));

    return {
      success: true,
      summary: criticalAccounts.length === 0
        ? `Account health gate clear: highest risk score is ${highestRisk}`
        : `Account health gate found ${criticalAccounts.length} red account(s); highest risk score is ${highestRisk}`,
      data: { criticalAccounts, highestRisk },
    };
  },
};
