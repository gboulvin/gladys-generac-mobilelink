// Scene actions (manifest `scene_actions`): handlers keyed by action key.
import { clientFor, refreshGenerators } from './devices/index.js';

export const SCENE_ACTIONS = {
  // Read the cloud now instead of waiting for the next poll. Never fire a
  // scene event as a consequence of the action itself beyond what the read
  // finds: the triggers only report real changes.
  async refresh_generators(gladys, { config }) {
    const generators = await refreshGenerators(gladys, clientFor(config));
    return {
      count: generators.length,
      running: generators.filter((g) => g.running).length,
      alerts: generators.filter((g) => g.alert > 0).length,
    };
  },
};
