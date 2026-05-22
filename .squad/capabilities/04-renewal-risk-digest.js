import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default {
  name: 'renewal-risk-digest',
  description: 'Writes a renewal-risk digest during housekeeping.',
  configShape: 'object',
  requires: ['data/customer-success-board.json'],
  phase: 'housekeeping',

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
    const threshold = Number(context.config.riskThreshold ?? 70);
    const includeExpansionSignals = context.config.includeExpansionSignals !== false;
    const riskyAccounts = board.accounts
      .filter(account => Number(account.riskScore ?? 0) >= threshold)
      .sort((a, b) => Number(b.riskScore ?? 0) - Number(a.riskScore ?? 0));

    const lines = [
      '# Renewal risk digest',
      '',
      `Risk threshold: ${threshold}`,
      '',
      ...riskyAccounts.flatMap(account => [
        `## ${account.name}`,
        '',
        `Risk score: ${account.riskScore}`,
        `Renewal date: ${account.renewalDate}`,
        `Executive sponsor: ${account.executiveSponsor}`,
        includeExpansionSignals ? `Expansion signal: ${account.expansionSignal}` : undefined,
        '',
      ].filter(Boolean)),
      riskyAccounts.length === 0 ? 'No accounts crossed the threshold. Enjoy the suspicious silence.' : '',
      '',
    ];

    const outputDir = join(context.teamRoot, 'output');
    await mkdir(outputDir, { recursive: true });
    await writeFile(join(outputDir, 'renewal-risk-digest.md'), lines.join('\n'), 'utf8');

    return {
      success: true,
      summary: `Renewal risk digest found ${riskyAccounts.length} account(s) at or above ${threshold}`,
      data: { riskyAccounts },
    };
  },
};
