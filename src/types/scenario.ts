// Scenario configuration types — defines the entire simulation structure as data

export interface ScenarioConfig {
  meta: ScenarioMeta;
  settings: ScenarioSettings;
  phases: PhaseConfig[];
  segments: SegmentConfig[];
  distribution_channels: ChannelConfig[];
  competitors: CompetitorConfig[];
  events: EventConfig[];
  ambassador_system: AmbassadorSystemConfig;
  research_reports: ResearchReport[];
  scoring: ScoringConfig;
  ai_prompts: AIPromptConfig;
  state_visibility: Record<string, VisibilityConfig>;
}

export interface ScenarioMeta {
  name: string;
  description: string;
  version: number;
}

export interface ScenarioSettings {
  total_weeks: number;
  fixed_starting_capital: number;
  market: string;
  macro_environment: 'boom' | 'normal' | 'recession';
  competitive_intensity: 'low' | 'medium' | 'high';
  noise_level: 'low' | 'medium' | 'high';
  ethical_dilemmas_enabled: boolean;
  mlm_option_enabled: boolean;
  popup_frequency: 'rare' | 'occasional' | 'frequent';
  event_frequency: 'low' | 'medium' | 'high';
  team_size: 'individual' | 'pairs' | 'teams';
}

// Phase configuration
export interface PhaseBriefing {
  goal: string;
  key_question: string;
  context: string;
  tips: string[];
  key_metrics: string[]; // state keys to highlight
}

export interface PhaseConfig {
  id: string;
  name: string;
  week_start: number;
  week_end: number;
  description: string;
  briefing: PhaseBriefing;
  decision_categories: DecisionCategory[];
  ethical_dilemma?: EthicalDilemmaConfig;
}

// Market research reports
export interface ResearchReport {
  id: string;
  name: string;
  description: string;
  cost: number;
  available_from_phase: string;
  reveals: string[]; // state keys or special data keys this report reveals
}

export interface DecisionCategory {
  id: string;
  name: string;
  description?: string;
  actions: ActionConfig[];
}

export interface ActionConfig {
  id: string;
  name: string;
  description?: string;
  params: Record<string, ActionParam>;
  effects: Record<string, string>; // state_path -> effect expression
  conditions?: string; // expression that must be true to show this action
}

export type ActionParam =
  | { type: 'select'; options: ActionParamOption[]; options_from?: string }
  | { type: 'number'; min: number; max: number; step?: number }
  | { type: 'currency'; min: number; max: number }
  | { type: 'text'; max_length?: number }
  | { type: 'boolean' };

export interface ActionParamOption {
  id: string;
  name: string;
  description?: string;
  cost?: number;
  time?: number;
  [key: string]: unknown; // allow arbitrary properties for effect calculations
}

// Segments
export interface SegmentConfig {
  id: string;
  name: string;
  size: 'small' | 'medium' | 'large';
  price_sensitivity: 'low' | 'medium' | 'high';
  trend_sensitivity: 'low' | 'medium' | 'high';
  description: string;
}

// Distribution channels
export interface ChannelConfig {
  id: string;
  name: string;
  available_from_phase: string;
  description?: string;
  params: Record<string, ActionParam>;
  performance_model: {
    base_cpm?: number;
    base_ctr?: number;
    base_conversion?: number;
    scale_decay?: number;
    noise?: number;
    [key: string]: unknown;
  };
  subtypes?: ChannelSubtype[];
}

export interface ChannelSubtype {
  id: string;
  name: string;
  cost_range: [number, number];
  conversion_range: [number, number];
  fraud_probability?: number;
  description?: string;
}

// Competitors
export interface CompetitorConfig {
  id: string;
  name: string;
  strategy: string;
  starting_awareness: number;
  description: string;
  behavior_model: {
    price_aggression: number;
    marketing_spend_growth: number;
    quality_score: number;
    funding_probability_by_week: Record<string, number>;
    shutdown_probability_by_week: Record<string, number>;
    [key: string]: unknown;
  };
}

// Events
export interface EventConfig {
  id: string;
  name: string;
  type: 'macro' | 'opportunity' | 'crisis' | 'competitor';
  description: string;
  trigger: EventTrigger;
  effects: Record<string, unknown>;
  narrative_prompt_context: string;
  choices?: Array<{
    id: string;
    label: string;
    effects: Record<string, unknown>;
  }>;
}

export type EventTrigger =
  | { type: 'random'; probability_per_week: number; earliest_week: number; latest_week?: number; once_per_game?: boolean; requires?: string }
  | { type: 'conditional'; condition: string; probability: number; once_per_game?: boolean }
  | { type: 'scheduled'; week: number };

// Ethical dilemmas
export interface EthicalDilemmaConfig {
  id: string;
  name: string;
  description: string;
  trigger_week_range: [number, number];
  trigger_condition?: string;
  options: EthicalOption[];
}

export interface EthicalOption {
  id: string;
  name: string;
  description: string;
  effects?: Record<string, unknown>;
  outcome_distribution?: Record<string, number>; // outcome_id -> probability
}

// Ambassador / MLM system
export interface AmbassadorSystemConfig {
  levels: AmbassadorLevelConfig[];
}

export interface AmbassadorLevelConfig {
  id: string;
  name: string;
  description: string;
  available_from_phase: string;
  config: Record<string, unknown>;
  outcomes?: Record<string, { probability: number; description: string; effects: Record<string, unknown> }>;
}

// Scoring
export interface ScoringConfig {
  financial: { weight: number; components: string[] };
  operational: { weight: number; components: string[] };
  strategic: { weight: number; components: string[] };
  ethical: { weight: number; components: string[] };
}

// AI Prompts
export interface AIPromptConfig {
  system_context: string;
  interview_style: string;
  noise_instructions: Record<string, string>;
  advisor_personalities: Record<string, string>;
}

// State visibility
export interface VisibilityConfig {
  visible: boolean;
  display?: 'numeric' | 'qualitative' | 'percentage';
  reveal_in_phase?: string;
  qualitative_labels?: Record<string, string>; // range -> label
}
