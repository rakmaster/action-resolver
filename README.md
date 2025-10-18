# 🎲 ActionResolver

Game-agnostic action resolver combining dice rolls, modifiers, and target comparison for RPG systems. Complete the action resolution chain from roll to outcome.

**[📚 View Documentation](https://rakmaster.github.io/action-resolver/)** | **[🎮 Interactive Playground](https://rakmaster.github.io/action-resolver/component.html)**

## ✨ Features

- 🎯 **Complete Resolution** - Roll + modifiers + comparison in one component
- 🎲 **Game-agnostic** - Works with D&D, Pathfinder, Call of Cthulhu, and more
- 📊 **Outcome Detection** - Success, failure, critical success, critical failure
- ⚖️ **Advantage/Disadvantage** - Built-in support for D&D 5e mechanics
- 📈 **Degrees of Success** - Configurable for Pathfinder 2e and other systems
- 🔢 **Margin Calculation** - See by how much you succeeded or failed
- 📜 **Roll History** - Track recent rolls with outcomes
- 🎨 **Visual Feedback** - Color-coded results with animations
- 📱 **Mobile-friendly** - Responsive design

## 📦 Installation

```bash
npm install @action-resolver/vue
```

## 🚀 Quick Start

```vue
<script setup>
import { VActionResolver } from '@action-resolver/vue';

const attackModifiers = [
  { id: '1', label: 'Strength', value: 3 },
  { id: '2', label: 'Proficiency', value: 3 },
  { id: '3', label: 'Magic Weapon', value: 1 }
];
</script>

<template>
  <VActionResolver
    dice="d20"
    :modifiers="attackModifiers"
    :target="18"
    show-breakdown
    @success="handleSuccess"
    @failure="handleFailure"
  />
</template>
```

## 📖 API Reference

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `dice` | `String` | `'d20'` | Dice notation to roll |
| `modifiers` | `ModifierSource[]` | `[]` | Array of modifiers to apply |
| `target` | `Number` | `undefined` | Target number/DC to beat |
| `comparison` | `String` | `'meet-or-beat'` | How to compare: 'meet-or-beat', 'beat', 'under', 'under-or-equal' |
| `advantage` | `Boolean` | `false` | Roll with advantage (2d20, take higher) |
| `disadvantage` | `Boolean` | `false` | Roll with disadvantage (2d20, take lower) |
| `autoRoll` | `Boolean` | `false` | Automatically roll on mount |
| `showBreakdown` | `Boolean` | `false` | Show detailed breakdown |
| `showRollDetails` | `Boolean` | `false` | Show individual die rolls |
| `showHistory` | `Boolean` | `false` | Show roll history |
| `historyLimit` | `Number` | `10` | Maximum history items |
| `rollButtonText` | `String` | `'Roll'` | Button text |
| `compact` | `Boolean` | `false` | Compact display mode |
| `disabled` | `Boolean` | `false` | Disable rolling |
| `systemConfig` | `GameSystemConfig` | `undefined` | Game system configuration |

### ModifierSource Interface

```typescript
interface ModifierSource {
  id: string;
  label: string;
  value: number;
  type?: string;
}
```

### ActionResult Interface

```typescript
interface ActionResult {
  rolled: number;           // Natural die roll
  modifiers: number;        // Total modifiers
  total: number;            // Final total
  target?: number;          // Target DC
  comparison?: ComparisonType;
  success: boolean;         // Did it succeed?
  outcome: OutcomeType;     // Degree of success
  margin: number;           // Margin of success/failure
  rolls?: number[];         // Individual die results
  criticalRoll?: boolean;   // Natural critical
  fumbleRoll?: boolean;     // Natural fumble
  advantage?: boolean;
  disadvantage?: boolean;
}
```

### Events

| Event | Payload | Description |
|-------|---------|-------------|
| `roll` | `ActionResult` | Emitted on every roll |
| `success` | `ActionResult` | Emitted on successful roll |
| `failure` | `ActionResult` | Emitted on failed roll |
| `critical` | `ActionResult` | Emitted on critical success |
| `fumble` | `ActionResult` | Emitted on critical failure |

### Slots

| Slot | Props | Description |
|------|-------|-------------|
| `button` | `{ rolling, disabled }` | Custom roll button |
| `result` | `{ result }` | Custom result display |

## 📝 Examples

### D&D 5e Attack Roll

```vue
<script setup>
const attackMods = [
  { id: 'str', label: 'Strength', value: 3 },
  { id: 'prof', label: 'Proficiency', value: 3 },
  { id: 'magic', label: '+1 Weapon', value: 1 }
];

function handleAttack(result) {
  if (result.success) {
    console.log(`Hit! Total: ${result.total}`);
    // Roll damage...
  }
}
</script>

<template>
  <VActionResolver
    dice="d20"
    :modifiers="attackMods"
    :target="enemyAC"
    show-breakdown
    show-roll-details
    @roll="handleAttack"
  />
</template>
```

### D&D 5e with Advantage

```vue
<template>
  <VActionResolver
    dice="d20"
    :modifiers="skillMods"
    :target="15"
    advantage
    show-roll-details
  />
  <!-- Rolls 2d20, takes highest -->
</template>
```

### Pathfinder 2e (Degrees of Success)

```vue
<script setup>
const pf2eConfig = {
  name: 'Pathfinder 2e',
  mode: 'target',
  comparison: 'meet-or-beat',
  criticalRules: {
    marginCritical: 10
  },
  degreesOfSuccess: {
    criticalSuccess: (total, target) => total >= target + 10,
    success: (total, target) => total >= target,
    failure: (total, target) => total < target,
    criticalFailure: (total, target) => total <= target - 10
  }
};
</script>

<template>
  <VActionResolver
    dice="d20"
    :modifiers="modifiers"
    :target="dc"
    :system-config="pf2eConfig"
    show-breakdown
  />
</template>
```

### Call of Cthulhu (Roll Under)

```vue
<template>
  <VActionResolver
    dice="d100"
    :target="skillValue"
    comparison="under-or-equal"
    show-breakdown
  />
  <!-- Success if d100 ≤ skill value -->
</template>
```

### Saving Throw

```vue
<script setup>
const saveMods = [
  { id: 'con', label: 'Constitution', value: 2 },
  { id: 'prof', label: 'Proficiency', value: 3 }
];
</script>

<template>
  <VActionResolver
    dice="d20"
    :modifiers="saveMods"
    :target="spellDC"
    roll-button-text="Save!"
    @success="avoidDamage"
    @failure="takeDamage"
  />
</template>
```

### With History

```vue
<template>
  <VActionResolver
    dice="d20"
    :modifiers="modifiers"
    :target="15"
    show-history
    :history-limit="5"
    show-breakdown
  />
</template>
```

### Custom Result Display

```vue
<template>
  <VActionResolver
    dice="d20"
    :modifiers="modifiers"
    :target="15"
  >
    <template #result="{ result }">
      <div class="custom-result">
        <h3>{{ result.success ? '✓ Success!' : '✗ Failed' }}</h3>
        <p>You rolled {{ result.total }} vs DC {{ result.target }}</p>
        <p v-if="result.margin > 0">Beat by {{ result.margin }}</p>
        <p v-else>Missed by {{ Math.abs(result.margin) }}</p>
      </div>
    </template>
  </VActionResolver>
</template>
```

### Auto-Roll on Mount

```vue
<template>
  <VActionResolver
    dice="d20"
    :modifiers="initiativeMods"
    auto-roll
    @roll="setInitiative"
  />
</template>
```

## 🎨 Theming

Customize appearance with CSS variables:

```css
.v-action-resolver {
  --resolver-primary: #667eea;
  --resolver-success: #48bb78;
  --resolver-failure: #f56565;
  --resolver-critical: #ed8936;
  --resolver-border: #e2e8f0;
  --resolver-bg: #ffffff;
  --resolver-text: #2d3748;
}
```

## 🎯 Use Cases

- **Attack Rolls** - Complete attack resolution with AC comparison
- **Skill Checks** - Roll + modifiers vs DC
- **Saving Throws** - Constitution, Dexterity, Wisdom saves
- **Initiative** - Auto-roll initiative on combat start
- **Ability Checks** - Strength, Dexterity, Intelligence checks
- **Spell Attacks** - Spell attack rolls vs AC
- **Contested Rolls** - Opposed checks between characters

## 🔗 Related Components

- **[@dice-roller/core](https://github.com/rakmaster/dice-roller)** - Core dice rolling engine
- **[@modifier-calculator/vue](https://github.com/rakmaster/modifier-calculator)** - Modifier aggregation
- **[@stat-field/vue](https://github.com/rakmaster/stat-field)** - Stat generation with dice

## 🛠️ Development

```bash
# Install dependencies
npm install

# Run demo
open demo.html

# Build library
npm run build
```

## 📄 License

MIT © Logan

## 🔗 Links

- [Demo](https://rakmaster.github.io/action-resolver/)
- [GitHub](https://github.com/rakmaster/action-resolver)
- [npm](https://www.npmjs.com/package/@action-resolver/vue)
