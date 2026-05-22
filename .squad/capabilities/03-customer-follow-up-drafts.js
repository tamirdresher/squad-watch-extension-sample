import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default {
  name: 'customer-follow-up-drafts',
  description: 'Writes customer-facing follow-up drafts after execute finishes.',
  configShape: 'boolean',
  requires: ['data/customer-success-board.json'],
  phase: 'post-execute',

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
    const lines = [
      '# Customer follow-up drafts',
      '',
      `Round: ${context.round}`,
      '',
      ...board.completedWork.flatMap(item => [
        `## ${item.account}: ${item.title}`,
        '',
        `Owner: ${item.owner}`,
        '',
        `Draft: ${item.followUp}`,
        '',
        `Internal note: ${item.internalNote}`,
        '',
      ]),
    ];

    const outputDir = join(context.teamRoot, 'output');
    await mkdir(outputDir, { recursive: true });
    await writeFile(join(outputDir, 'customer-follow-up-drafts.md'), lines.join('\n'), 'utf8');

    return {
      success: true,
      summary: `Wrote ${board.completedWork.length} customer follow-up draft(s)`,
      data: { draftCount: board.completedWork.length },
    };
  },
};
