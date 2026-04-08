import { z } from 'zod/v4';

// Zod schemas for validating scenario config at runtime

const ActionParamOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
}).passthrough(); // Allow extra properties for effect calculations

const ActionParamSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('select'), options: z.array(ActionParamOptionSchema), options_from: z.string().optional() }),
  z.object({ type: z.literal('number'), min: z.number(), max: z.number(), step: z.number().optional() }),
  z.object({ type: z.literal('currency'), min: z.number(), max: z.number() }),
  z.object({ type: z.literal('text'), max_length: z.number().optional() }),
  z.object({ type: z.literal('boolean') }),
]);

const ActionConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  params: z.record(z.string(), ActionParamSchema),
  effects: z.record(z.string(), z.string()),
  conditions: z.string().optional(),
});

const EthicalOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  effects: z.record(z.string(), z.unknown()).optional(),
  outcome_distribution: z.record(z.string(), z.number()).optional(),
});

const EthicalDilemmaSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  trigger_week_range: z.tuple([z.number(), z.number()]),
  trigger_condition: z.string().optional(),
  options: z.array(EthicalOptionSchema),
});

const DecisionCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  actions: z.array(ActionConfigSchema),
});

const PhaseBriefingSchema = z.object({
  goal: z.string(),
  key_question: z.string(),
  context: z.string(),
  tips: z.array(z.string()),
  key_metrics: z.array(z.string()),
});

const PhaseConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  week_start: z.number(),
  week_end: z.number(),
  description: z.string(),
  briefing: PhaseBriefingSchema,
  decision_categories: z.array(DecisionCategorySchema),
  ethical_dilemma: EthicalDilemmaSchema.optional(),
});

const ResearchReportSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  cost: z.number(),
  available_from_phase: z.string(),
  reveals: z.array(z.string()),
});

const SegmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.enum(['small', 'medium', 'large']),
  price_sensitivity: z.enum(['low', 'medium', 'high']),
  trend_sensitivity: z.enum(['low', 'medium', 'high']),
  description: z.string(),
});

const ChannelSubtypeSchema = z.object({
  id: z.string(),
  name: z.string(),
  cost_range: z.tuple([z.number(), z.number()]),
  conversion_range: z.tuple([z.number(), z.number()]),
  fraud_probability: z.number().optional(),
  description: z.string().optional(),
});

const ChannelConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  available_from_phase: z.string(),
  description: z.string().optional(),
  params: z.record(z.string(), ActionParamSchema),
  performance_model: z.object({
    base_cpm: z.number().optional(),
    base_ctr: z.number().optional(),
    base_conversion: z.number().optional(),
    scale_decay: z.number().optional(),
    noise: z.number().optional(),
  }).passthrough(),
  subtypes: z.array(ChannelSubtypeSchema).optional(),
});

const CompetitorSchema = z.object({
  id: z.string(),
  name: z.string(),
  strategy: z.string(),
  starting_awareness: z.number(),
  description: z.string(),
  behavior_model: z.object({
    price_aggression: z.number(),
    marketing_spend_growth: z.number(),
    quality_score: z.number(),
    funding_probability_by_week: z.record(z.string(), z.number()),
    shutdown_probability_by_week: z.record(z.string(), z.number()),
  }).passthrough(),
});

const EventTriggerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('random'), probability_per_week: z.number(), earliest_week: z.number(), latest_week: z.number().optional(), once_per_game: z.boolean().optional(), requires: z.string().optional() }),
  z.object({ type: z.literal('conditional'), condition: z.string(), probability: z.number(), once_per_game: z.boolean().optional() }),
  z.object({ type: z.literal('scheduled'), week: z.number() }),
]);

const EventConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['macro', 'opportunity', 'crisis', 'competitor']),
  description: z.string(),
  trigger: EventTriggerSchema,
  effects: z.record(z.string(), z.unknown()),
  narrative_prompt_context: z.string(),
  choices: z.array(z.object({
    id: z.string(),
    label: z.string(),
    effects: z.record(z.string(), z.unknown()),
  })).optional(),
});

const AmbassadorLevelSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  available_from_phase: z.string(),
  config: z.record(z.string(), z.unknown()),
  outcomes: z.record(z.string(), z.object({
    probability: z.number(),
    description: z.string(),
    effects: z.record(z.string(), z.unknown()),
  })).optional(),
});

const ScoringSchema = z.object({
  financial: z.object({ weight: z.number(), components: z.array(z.string()) }),
  operational: z.object({ weight: z.number(), components: z.array(z.string()) }),
  strategic: z.object({ weight: z.number(), components: z.array(z.string()) }),
  ethical: z.object({ weight: z.number(), components: z.array(z.string()) }),
});

const VisibilitySchema = z.object({
  visible: z.boolean(),
  display: z.enum(['numeric', 'qualitative', 'percentage']).optional(),
  reveal_in_phase: z.string().optional(),
  qualitative_labels: z.record(z.string(), z.string()).optional(),
});

export const ScenarioConfigSchema = z.object({
  meta: z.object({
    name: z.string(),
    description: z.string(),
    version: z.number(),
  }),
  settings: z.object({
    total_weeks: z.number(),
    fixed_starting_capital: z.number(),
    market: z.string(),
    macro_environment: z.enum(['boom', 'normal', 'recession']),
    competitive_intensity: z.enum(['low', 'medium', 'high']),
    noise_level: z.enum(['low', 'medium', 'high']),
    ethical_dilemmas_enabled: z.boolean(),
    mlm_option_enabled: z.boolean(),
    popup_frequency: z.enum(['rare', 'occasional', 'frequent']),
    event_frequency: z.enum(['low', 'medium', 'high']),
    team_size: z.enum(['individual', 'pairs', 'teams']),
  }),
  phases: z.array(PhaseConfigSchema),
  segments: z.array(SegmentSchema),
  distribution_channels: z.array(ChannelConfigSchema),
  competitors: z.array(CompetitorSchema),
  events: z.array(EventConfigSchema),
  ambassador_system: z.object({ levels: z.array(AmbassadorLevelSchema) }),
  research_reports: z.array(ResearchReportSchema),
  scoring: ScoringSchema,
  ai_prompts: z.object({
    system_context: z.string(),
    interview_style: z.string(),
    noise_instructions: z.record(z.string(), z.string()),
    advisor_personalities: z.record(z.string(), z.string()),
  }),
  state_visibility: z.record(z.string(), VisibilitySchema),
});

export type ValidatedScenarioConfig = z.infer<typeof ScenarioConfigSchema>;
