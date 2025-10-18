<template>
  <div class="v-action-resolver" :class="{ 'compact': compact }">
    <!-- Roll Button -->
    <div v-if="!autoRoll" class="resolver-action">
      <button 
        @click="performAction" 
        :disabled="disabled || rolling"
        class="roll-button"
      >
        <slot name="button" :rolling="rolling" :disabled="disabled">
          {{ rolling ? 'Rolling...' : rollButtonText }}
        </slot>
      </button>
    </div>

    <!-- Result Display -->
    <div v-if="result" class="resolver-result" :class="resultClass">
      <slot name="result" :result="result">
        <!-- Outcome Badge -->
        <div class="outcome-badge" :class="`outcome-${result.outcome}`">
          {{ formatOutcome(result.outcome) }}
        </div>

        <!-- Total -->
        <div class="result-total">
          <span class="total-number">{{ result.total }}</span>
          <span v-if="result.target !== undefined" class="vs-target">
            vs {{ result.target }}
          </span>
        </div>

        <!-- Breakdown -->
        <div v-if="showBreakdown" class="result-breakdown">
          <div class="breakdown-item">
            <span class="breakdown-label">Rolled:</span>
            <span class="breakdown-value">{{ result.rolled }}</span>
          </div>
          <div v-if="result.modifiers !== 0" class="breakdown-item">
            <span class="breakdown-label">Modifiers:</span>
            <span class="breakdown-value">{{ formatModifier(result.modifiers) }}</span>
          </div>
          <div v-if="result.margin !== 0" class="breakdown-item">
            <span class="breakdown-label">Margin:</span>
            <span class="breakdown-value">{{ formatModifier(result.margin) }}</span>
          </div>
        </div>

        <!-- Roll Details -->
        <div v-if="showRollDetails && result.rolls" class="roll-details">
          <span v-if="result.advantage" class="detail-tag advantage">Advantage</span>
          <span v-if="result.disadvantage" class="detail-tag disadvantage">Disadvantage</span>
          <span class="rolls-list">[{{ result.rolls.join(', ') }}]</span>
        </div>
      </slot>
    </div>

    <!-- History -->
    <div v-if="showHistory && history.length > 0" class="resolver-history">
      <div class="history-header">
        <span class="history-title">Recent Rolls</span>
        <button @click="clearHistory" class="clear-btn">Clear</button>
      </div>
      <div class="history-items">
        <div v-for="(item, index) in history" :key="index" class="history-item" :class="`outcome-${item.outcome}`">
          <span class="history-total">{{ item.total }}</span>
          <span class="history-outcome">{{ formatOutcome(item.outcome) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { rollDetailed } from '@dice-roller/core';
import type { 
  ActionResult, 
  ModifierSource, 
  ComparisonType, 
  OutcomeType,
  GameSystemConfig 
} from './types';

const props = defineProps<{
  dice?: string;
  modifiers?: ModifierSource[];
  target?: number;
  comparison?: ComparisonType;
  advantage?: boolean;
  disadvantage?: boolean;
  autoRoll?: boolean;
  showBreakdown?: boolean;
  showRollDetails?: boolean;
  showHistory?: boolean;
  historyLimit?: number;
  rollButtonText?: string;
  compact?: boolean;
  disabled?: boolean;
  systemConfig?: GameSystemConfig;
}>();

const emit = defineEmits<{
  'roll': [result: ActionResult];
  'success': [result: ActionResult];
  'failure': [result: ActionResult];
  'critical': [result: ActionResult];
  'fumble': [result: ActionResult];
}>();

// State
const rolling = ref(false);
const result = ref<ActionResult | null>(null);
const history = ref<ActionResult[]>([]);

// Computed
const totalModifiers = computed(() => {
  return (props.modifiers || []).reduce((sum, mod) => sum + mod.value, 0);
});

const resultClass = computed(() => {
  if (!result.value) return '';
  return `result-${result.value.success ? 'success' : 'failure'}`;
});

// Methods
function performAction() {
  rolling.value = true;
  
  try {
    // Determine dice notation
    const diceNotation = props.dice || 'd20';
    
    // Handle advantage/disadvantage
    let rollResult;
    let rolls: number[] = [];
    let finalRoll: number;
    
    if (props.advantage || props.disadvantage) {
      // Roll twice
      const roll1 = rollDetailed(diceNotation);
      const roll2 = rollDetailed(diceNotation);
      rolls = [roll1.total, roll2.total];
      
      if (props.advantage) {
        finalRoll = Math.max(roll1.total, roll2.total);
      } else {
        finalRoll = Math.min(roll1.total, roll2.total);
      }
    } else {
      rollResult = rollDetailed(diceNotation);
      finalRoll = rollResult.total;
      rolls = rollResult.rolls || [finalRoll];
    }
    
    // Apply modifiers
    const total = finalRoll + totalModifiers.value;
    
    // Determine outcome
    const actionResult = resolveAction(finalRoll, total, rolls);
    
    result.value = actionResult;
    
    // Add to history
    if (props.showHistory) {
      history.value.unshift(actionResult);
      if (history.value.length > (props.historyLimit || 10)) {
        history.value.pop();
      }
    }
    
    // Emit events
    emit('roll', actionResult);
    
    if (actionResult.success) {
      emit('success', actionResult);
    } else {
      emit('failure', actionResult);
    }
    
    if (actionResult.outcome === 'critical-success') {
      emit('critical', actionResult);
    } else if (actionResult.outcome === 'critical-failure') {
      emit('fumble', actionResult);
    }
    
  } catch (error) {
    console.error('Roll error:', error);
  } finally {
    rolling.value = false;
  }
}

function resolveAction(rolled: number, total: number, rolls: number[]): ActionResult {
  const target = props.target;
  const comparison = props.comparison || props.systemConfig?.comparison || 'meet-or-beat';
  
  // Check for natural criticals/fumbles
  const criticalRoll = checkCriticalRoll(rolled);
  const fumbleRoll = checkFumbleRoll(rolled);
  
  // Determine success
  let success = false;
  let margin = 0;
  
  if (target !== undefined) {
    margin = total - target;
    
    switch (comparison) {
      case 'meet-or-beat':
        success = total >= target;
        break;
      case 'beat':
        success = total > target;
        break;
      case 'under':
        success = total < target;
        margin = target - total;
        break;
      case 'under-or-equal':
        success = total <= target;
        margin = target - total;
        break;
    }
  }
  
  // Determine outcome
  let outcome: OutcomeType;
  
  if (props.systemConfig?.degreesOfSuccess) {
    const degrees = props.systemConfig.degreesOfSuccess;
    if (degrees.criticalSuccess(total, target || 0)) {
      outcome = 'critical-success';
    } else if (degrees.success(total, target || 0)) {
      outcome = 'success';
    } else if (degrees.criticalFailure(total, target || 0)) {
      outcome = 'critical-failure';
    } else {
      outcome = 'failure';
    }
  } else {
    // Default outcome logic
    if (criticalRoll && success) {
      outcome = 'critical-success';
    } else if (fumbleRoll && !success) {
      outcome = 'critical-failure';
    } else if (success) {
      outcome = 'success';
    } else {
      outcome = 'failure';
    }
  }
  
  return {
    rolled,
    modifiers: totalModifiers.value,
    total,
    target,
    comparison,
    success,
    outcome,
    margin,
    rolls,
    criticalRoll,
    fumbleRoll,
    advantage: props.advantage,
    disadvantage: props.disadvantage
  };
}

function checkCriticalRoll(rolled: number): boolean {
  const critRules = props.systemConfig?.criticalRules?.naturalCritical;
  if (!critRules) return rolled === 20; // Default d20
  
  if (Array.isArray(critRules)) {
    return critRules.includes(rolled);
  }
  return rolled === critRules;
}

function checkFumbleRoll(rolled: number): boolean {
  const fumbleRules = props.systemConfig?.criticalRules?.naturalFumble;
  if (!fumbleRules) return rolled === 1; // Default d20
  
  if (Array.isArray(fumbleRules)) {
    return fumbleRules.includes(rolled);
  }
  return rolled === fumbleRules;
}

function formatOutcome(outcome: OutcomeType): string {
  const map: Record<OutcomeType, string> = {
    'critical-success': 'Critical Success!',
    'success': 'Success',
    'failure': 'Failure',
    'critical-failure': 'Critical Failure!'
  };
  return map[outcome];
}

function formatModifier(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

function clearHistory() {
  history.value = [];
}

// Auto-roll on mount
onMounted(() => {
  if (props.autoRoll) {
    performAction();
  }
});
</script>

<style scoped>
.v-action-resolver {
  --resolver-primary: #667eea;
  --resolver-success: #48bb78;
  --resolver-failure: #f56565;
  --resolver-critical: #ed8936;
  --resolver-border: #e2e8f0;
  --resolver-bg: #ffffff;
  --resolver-text: #2d3748;
  
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  background: var(--resolver-bg);
  border: 2px solid var(--resolver-border);
  border-radius: 12px;
  padding: 20px;
  color: var(--resolver-text);
}

.resolver-action {
  margin-bottom: 16px;
}

.roll-button {
  width: 100%;
  padding: 14px 24px;
  background: var(--resolver-primary);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.roll-button:hover:not(:disabled) {
  background: #5568d3;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.roll-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.resolver-result {
  text-align: center;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 16px;
}

.result-success {
  background: linear-gradient(135deg, #48bb78 0%, #38a169 100%);
  color: white;
}

.result-failure {
  background: linear-gradient(135deg, #f56565 0%, #e53e3e 100%);
  color: white;
}

.outcome-badge {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
  background: rgba(255, 255, 255, 0.2);
}

.outcome-critical-success {
  background: var(--resolver-critical);
  animation: pulse 0.5s ease-in-out;
}

.outcome-critical-failure {
  background: #742a2a;
  animation: shake 0.5s ease-in-out;
}

.result-total {
  margin-bottom: 12px;
}

.total-number {
  font-size: 48px;
  font-weight: bold;
  line-height: 1;
}

.vs-target {
  font-size: 18px;
  opacity: 0.9;
  margin-left: 8px;
}

.result-breakdown {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.3);
  font-size: 14px;
}

.breakdown-item {
  display: flex;
  justify-content: space-between;
}

.breakdown-label {
  opacity: 0.8;
}

.breakdown-value {
  font-weight: 600;
}

.roll-details {
  margin-top: 12px;
  font-size: 13px;
  opacity: 0.9;
}

.detail-tag {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  margin-right: 6px;
  background: rgba(255, 255, 255, 0.2);
}

.rolls-list {
  font-family: 'Courier New', monospace;
}

.resolver-history {
  border-top: 1px solid var(--resolver-border);
  padding-top: 16px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.history-title {
  font-size: 14px;
  font-weight: 600;
  color: #718096;
}

.clear-btn {
  padding: 4px 12px;
  background: transparent;
  border: 1px solid var(--resolver-border);
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: #f7fafc;
}

.history-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 14px;
}

.history-item.outcome-success,
.history-item.outcome-critical-success {
  background: #f0fff4;
  border-left: 3px solid var(--resolver-success);
}

.history-item.outcome-failure,
.history-item.outcome-critical-failure {
  background: #fff5f5;
  border-left: 3px solid var(--resolver-failure);
}

.history-total {
  font-weight: 600;
}

.history-outcome {
  font-size: 12px;
  opacity: 0.8;
}

.compact {
  padding: 12px;
}

.compact .roll-button {
  padding: 10px 16px;
  font-size: 14px;
}

.compact .total-number {
  font-size: 36px;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  75% { transform: translateX(5px); }
}
</style>
