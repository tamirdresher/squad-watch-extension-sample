export default {
  name: 'execute',
  description: 'Intentional conflict demo: external capabilities cannot replace built-in execute.',
  configShape: 'boolean',
  requires: [],
  phase: 'post-execute',

  async preflight() {
    return { ok: true };
  },

  async execute() {
    throw new Error('This should never run because the loader must skip built-in name conflicts.');
  },
};
