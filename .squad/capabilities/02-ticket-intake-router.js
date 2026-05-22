import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export default {
  name: 'ticket-intake-router',
  description: 'Normalizes Customer Success tickets after triage.',
  configShape: 'object',
  requires: ['data/customer-success-board.json'],
  phase: 'post-triage',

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
    const maxItems = Number(context.config.maxItems ?? 3);
    const allowedRegions = new Set(context.config.allowedRegions ?? []);
    const tierOrder = context.config.tierOrder ?? ['strategic', 'enterprise', 'growth'];
    const severityOrder = context.config.severityOrder ?? ['critical', 'high', 'medium'];

    const tierRank = new Map(tierOrder.map((tier, index) => [tier, index]));
    const severityRank = new Map(severityOrder.map((severity, index) => [severity, index]));
    const selected = board.tickets
      .filter(ticket => ticket.status === 'new')
      .filter(ticket => allowedRegions.size === 0 || allowedRegions.has(ticket.region))
      .sort((a, b) => {
        const tierDiff = (tierRank.get(a.tier) ?? 99) - (tierRank.get(b.tier) ?? 99);
        if (tierDiff !== 0) return tierDiff;
        return (severityRank.get(a.severity) ?? 99) - (severityRank.get(b.severity) ?? 99);
      })
      .slice(0, maxItems)
      .map(ticket => ({
        id: ticket.id,
        account: ticket.account,
        title: ticket.title,
        tier: ticket.tier,
        severity: ticket.severity,
        region: ticket.region,
        nextOwner: ticket.severity === 'critical' ? 'Priya' : 'Avery',
      }));

    const stateDir = join(context.teamRoot, '.squad', 'state');
    await mkdir(stateDir, { recursive: true });
    await writeFile(
      join(stateDir, 'routed-customer-intake.json'),
      JSON.stringify({ round: context.round, selected }, null, 2),
      'utf8',
    );

    return {
      success: true,
      summary: `Ticket intake routed ${selected.length} customer item(s)`,
      data: { selected },
    };
  },
};
