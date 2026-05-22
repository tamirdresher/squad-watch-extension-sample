export default {
  name: 'optional-crm-sync',
  description: 'Demonstrates a skipped capability when an optional CRM integration is not configured.',
  configShape: 'object',
  requires: ['CUSTOMER_SUCCESS_CRM_WEBHOOK environment variable'],
  phase: 'housekeeping',

  async preflight(context) {
    const envName = String(context.config.webhookEnv ?? 'CUSTOMER_SUCCESS_CRM_WEBHOOK');
    if (!process.env[envName]) {
      return { ok: false, reason: `${envName} is not set` };
    }

    return { ok: true };
  },

  async execute(context) {
    const envName = String(context.config.webhookEnv ?? 'CUSTOMER_SUCCESS_CRM_WEBHOOK');
    return {
      success: true,
      summary: `Would sync customer-success housekeeping notes via ${envName}`,
      data: { envName },
    };
  },
};
