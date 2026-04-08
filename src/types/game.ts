// Core game state and turn types

export type Phase = 'discovery' | 'mvp' | 'pivot' | 'scale';
export type GameStatus = 'active' | 'paused' | 'completed' | 'quit';
export type UserRole = 'student' | 'instructor' | 'admin';

export interface FoundingChoices {
  founder_background: 'design' | 'business' | 'marketing' | 'technical';
  has_cofounder: boolean;
  cofounder_type?: 'design' | 'business' | 'marketing' | 'technical';
  starting_network: 'fashion' | 'tech' | 'college' | 'none';
}

export interface Metrics {
  burn_rate: number;
  runway_months: number;
  conversion_rate: number;
  cac_by_channel: Record<string, number>;
  ltv: number;
  ltv_cac_ratio: number;
  gross_margin: number;
  mrr: number;
  growth_rate: number;
  burn_multiple: number;
}

export interface ProductLine {
  id: string;
  name: string;
  style: string;
  price_tier: string;
  quality_tier: string;
  size_range: string;
  production_source: 'domestic' | 'overseas';
  unit_cost: number;
  retail_price: number;
}

export interface HiredMember {
  id: string;
  role: string;
  type: 'freelancer' | 'part_time' | 'full_time';
  weekly_cost: number;
  hired_week: number;
  skill_level: number;
}

export interface AmbassadorProgram {
  level: 0 | 1 | 2 | 3;
  count: number;
  recruitment_rate: number;
  sales_volume: number;
  churn: number;
  inventory_burden: number;
  sentiment: number;
  regulatory_risk: number;
}

export interface EquityTable {
  founder: number;
  cofounder?: number;
  investors: Record<string, number>;
  option_pool: number;
}

export interface ActiveEffect {
  id: string;
  source_event: string;
  modifier_key: string;
  modifier_value: number;
  expires_week: number;
}

export interface EthicalDecision {
  week: number;
  phase: Phase;
  dilemma_id: string;
  choice_id: string;
  outcome_id: string;
  consequence_description: string;
}

export interface ChannelState {
  budget: number;
  time_allocated: number;
  total_spend: number;
  total_revenue_attributed: number;
  impressions: number;
  clicks: number;
  purchases: number;
  active: boolean;
}

export interface GameState {
  // Financial
  cash: number;
  revenue_history: number[];
  total_revenue: number;

  // Founder
  founder_energy: number;
  weeks_elapsed: number;

  // Discovery
  interviews_completed: Record<string, number>;
  interview_quality_score: number; // hidden
  signal_clarity: number; // hidden
  hypotheses: string[];

  // Network & advisors
  network_connections: string[];
  advisor_trust: number; // hidden

  // Positioning (set during discovery)
  aesthetic_direction: string;
  price_tier: string;
  brand_angle: string;

  // Product (from Phase 2+)
  product_lines: ProductLine[];
  inventory: Record<string, number>; // sku_id -> units
  dead_stock: Record<string, number>;

  // Sales & customers
  units_sold: Record<string, number>;
  return_rate: number;
  avg_order_value: number;
  repeat_purchase_rate: number;

  // Brand & marketing
  brand_awareness: number; // hidden
  brand_reputation: number; // partially hidden
  website_quality: number;
  social_followers: number;
  email_list_size: number;

  // Distribution
  distribution_channels: Record<string, ChannelState>;

  // Ambassador/MLM
  ambassador_program: AmbassadorProgram;

  // Team
  hired_members: HiredMember[];
  team_morale: number;

  // Finance & fundraising
  equity_table: EquityTable;
  total_raised: number;
  investor_interest: string; // qualitative

  // Suppliers
  suppliers: Record<string, { reliability: number; lead_time_weeks: number }>; // hidden
  pending_deliveries: Array<{ supplier_id: string; sku_id: string; units: number; arrives_week: number }>;

  // Competitors (visible external state only)
  competitor_states: Record<string, {
    name: string;
    visible_actions: string[];
    perceived_strength: string;
    is_alive: boolean;
  }>;

  // Events & effects
  active_effects: ActiveEffect[];
  ethical_decisions: EthicalDecision[];

  // Hidden operational
  operational_debt: number; // hidden
  supplier_reliability: Record<string, number>; // hidden

  // Derived metrics (calculated each turn)
  metrics: Metrics;

  // Storefront
  sales_channel: string;
  brand_name: string;
  photography_quality: number;

  // Purchased research reports
  purchased_reports: string[];
}

export interface TurnDecision {
  action_id: string;
  category_id: string;
  params: Record<string, unknown>;
}

export interface TurnSubmission {
  decisions: TurnDecision[];
  journal_entry: string;
}

export interface NarrativeContent {
  customer_interviews: Array<{
    segment: string;
    transcript: string;
    quality: string;
  }>;
  advisor_messages: Array<{
    advisor: string;
    message: string;
    tone: string;
  }>;
  market_news: Array<{
    headline: string;
    body: string;
    type: string;
  }>;
  social_media: Array<{
    platform: string;
    content: string;
    sentiment: string;
    engagement: number;
  }>;
  competitor_updates: Array<{
    competitor: string;
    action: string;
    detail: string;
  }>;
  events: Array<{
    event_id: string;
    title: string;
    description: string;
    choices?: Array<{ id: string; label: string }>;
  }>;
  dashboard_summary: string;
}

export interface Turn {
  id: string;
  session_id: string;
  week: number;
  phase: Phase;
  decisions: TurnDecision[];
  journal_entry: string;
  state_before: GameState;
  state_after: GameState;
  events_fired: Array<{ event_id: string; data: Record<string, unknown> }>;
  narrative: NarrativeContent | null;
  processing_status: 'pending' | 'processing' | 'complete' | 'error';
  created_at: string;
}

export interface GameSession {
  id: string;
  team_id: string;
  course_id: string;
  current_week: number;
  current_phase: Phase;
  status: GameStatus;
  state: GameState;
  founding_choices: FoundingChoices;
  random_seed: number;
  created_at: string;
  updated_at: string;
}
