export type ResolutionMode = 'target' | 'opposed' | 'threshold';
export type ComparisonType = 'meet-or-beat' | 'beat' | 'under' | 'under-or-equal';
export type OutcomeType = 'critical-success' | 'success' | 'failure' | 'critical-failure';

export interface ModifierSource {
  id: string;
  label: string;
  value: number;
  type?: string;
}

export interface ActionResult {
  // Roll details
  rolled: number;
  modifiers: number;
  total: number;
  
  // Comparison
  target?: number;
  comparison?: ComparisonType;
  
  // Outcome
  success: boolean;
  outcome: OutcomeType;
  margin: number;
  
  // Additional data
  rolls?: number[];
  criticalRoll?: boolean;
  fumbleRoll?: boolean;
  advantage?: boolean;
  disadvantage?: boolean;
}

export interface DegreeOfSuccess {
  criticalSuccess: (total: number, target: number) => boolean;
  success: (total: number, target: number) => boolean;
  failure: (total: number, target: number) => boolean;
  criticalFailure: (total: number, target: number) => boolean;
}

export interface GameSystemConfig {
  name: string;
  mode: ResolutionMode;
  comparison: ComparisonType;
  criticalRules?: {
    naturalCritical?: number | number[];  // e.g., 20 for d20
    naturalFumble?: number | number[];    // e.g., 1 for d20
    marginCritical?: number;              // e.g., 10 for PF2e
  };
  degreesOfSuccess?: DegreeOfSuccess;
}
