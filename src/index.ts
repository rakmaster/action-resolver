import VActionResolver from './VActionResolver.vue';
import type { App } from 'vue';

// Export component
export { VActionResolver };

// Export plugin for Vue.use()
export default {
  install(app: App) {
    app.component('VActionResolver', VActionResolver);
  }
};

// Export types
export type {
  ActionResult,
  ModifierSource,
  ResolutionMode,
  ComparisonType,
  OutcomeType,
  DegreeOfSuccess,
  GameSystemConfig
} from './types';
