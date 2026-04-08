// Game engine orchestrator — pure function pipeline
// processTurn(state, decisions, config, week, seed) → { newState, events, phaseTransition }

import type { GameState, TurnDecision } from '@/types/game';
import type { ScenarioConfig, PhaseConfig, EventConfig } from '@/types/scenario';
import { createSeededRandom, cloneState, clamp, round, type SeededRandom } from './utils';
import { processSpecialDecisions, processEthicalDilemma } from './decisions';

export interface TurnResult {
  newState: GameState;
  events: FiredEvent[];
  phaseTransition: string | null;
}

export interface FiredEvent {
  event_id: string;
  data: Record<string, unknown>;
}

/**
 * Get category-based diminishing returns multiplier.
 * Repeating the same category has reduced effectiveness:
 * 1st in category: 100%, 2nd: 85%, 3rd: 70%, 4th+: 55%
 * Different categories don't penalize each other.
 */
function getCategoryMultiplier(categoryId: string, categoryCounts: Record<string, number>): number {
  const count = categoryCounts[categoryId] || 0;
  if (count === 0) return 1.0;
  if (count === 1) return 0.85;
  if (count === 2) return 0.70;
  return 0.55;
}

/**
 * Process a full phase. Applies all decisions with diminishing returns,
 * then simulates every week in the phase passively.
 * Pure function — no side effects, no DB calls.
 */
export function processPhase(
  currentState: GameState,
  decisions: TurnDecision[],
  config: ScenarioConfig,
  phaseId: string,
  seed: number
): TurnResult {
  const phase = config.phases.find(p => p.id === phaseId);
  if (!phase) {
    return { newState: cloneState(currentState), events: [], phaseTransition: null };
  }

  const state = cloneState(currentState);
  const events: FiredEvent[] = [];

  // Use phase start week for initial RNG seed
  const rng = createSeededRandom(seed, phase.week_start);

  // 1. Apply all decisions with category-based diminishing returns
  const categoryCounts: Record<string, number> = {};
  for (const decision of decisions) {
    const multiplier = getCategoryMultiplier(decision.category_id, categoryCounts);
    applyDecision(state, decision, config, phase, rng, multiplier);
    categoryCounts[decision.category_id] = (categoryCounts[decision.category_id] || 0) + 1;
  }

  // 1b. Apply special decision logic (products, hiring, channels, etc.)
  processSpecialDecisions(state, decisions, config, rng, phase.week_start);

  // 1c. Check for ethical dilemma
  if (config.settings.ethical_dilemmas_enabled && phase.ethical_dilemma) {
    const d = phase.ethical_dilemma;
    const alreadyResolved = state.ethical_decisions.some(e => e.dilemma_id === d.id);
    if (!alreadyResolved) {
      const dilemmaDecision = decisions.find(dec => dec.action_id === 'ethical_dilemma_response');
      if (dilemmaDecision) {
        const choiceId = (dilemmaDecision.params.choice as { id: string })?.id || (dilemmaDecision.params.choice_id as string);
        if (choiceId) {
          processEthicalDilemma(state, d.id, choiceId, config, rng, phase.week_start);
        }
      }
    }
  }

  // 2. Simulate every week in the phase passively
  for (let week = phase.week_start; week <= phase.week_end; week++) {
    const weekRng = createSeededRandom(seed, week);

    simulateWeek(state, config, week, weekRng);
    updateCompetitors(state, config, week, weekRng);

    // Check & fire events each week
    const firedEvents = checkEvents(state, config, week, weekRng);
    for (const event of firedEvents) {
      applyEventEffects(state, event, weekRng);
      events.push({ event_id: event.id, data: { name: event.name, type: event.type } });
    }

    // Expire old effects
    state.active_effects = state.active_effects.filter(e => e.expires_week > week);

    // Deduct weekly costs
    deductWeeklyCosts(state);

    // Partial energy recovery each week
    state.founder_energy = clamp(state.founder_energy + 5, 0, 100);

    // Track week
    state.weeks_elapsed = week;

    // Stop early if out of cash
    if (state.cash <= 0) break;
  }

  // 3. Calculate derived metrics after all weeks
  calculateMetrics(state, config);

  // 4. Determine next phase
  const phaseIndex = config.phases.findIndex(p => p.id === phaseId);
  const nextPhase = config.phases[phaseIndex + 1] ?? null;
  const phaseTransition = nextPhase ? nextPhase.id : null;

  return { newState: state, events, phaseTransition };
}

/**
 * Legacy single-week processTurn — kept for backward compatibility.
 */
export function processTurn(
  currentState: GameState,
  decisions: TurnDecision[],
  config: ScenarioConfig,
  week: number,
  seed: number
): TurnResult {
  const phase = getCurrentPhase(config, week);
  if (!phase) {
    return { newState: cloneState(currentState), events: [], phaseTransition: null };
  }
  return processPhase(currentState, decisions, config, phase.id, seed);
}

// --- Decision application ---

function applyDecision(
  state: GameState,
  decision: TurnDecision,
  config: ScenarioConfig,
  phase: PhaseConfig,
  rng: SeededRandom,
  multiplier: number = 1.0
) {
  // Find the action definition in the phase config
  const category = phase.decision_categories.find(c => c.id === decision.category_id);
  if (!category) return;

  const action = category.actions.find(a => a.id === decision.action_id);
  if (!action) return;

  // Apply each effect defined in the action config with diminishing returns
  for (const [path, expression] of Object.entries(action.effects)) {
    const value = evaluateEffect(expression, decision.params, state, rng) * multiplier;
    applyToState(state, path, value, decision.params);
  }
}

/**
 * Evaluate a simple effect expression.
 * Supports: numbers, +/-, params.X, random(min,max), state.X
 */
function evaluateEffect(
  expression: string,
  params: Record<string, unknown>,
  state: GameState,
  rng: SeededRandom
): number {
  // Simple expression evaluator — handles common patterns
  let expr = expression;

  // Replace random(min, max) with actual random value
  expr = expr.replace(/random\(([^,]+),\s*([^)]+)\)/g, (_, min, max) => {
    return String(rng.between(parseFloat(min), parseFloat(max)));
  });

  // Replace params.X.Y references
  expr = expr.replace(/params\.(\w+)\.(\w+)/g, (_, param, prop) => {
    const val = params[param];
    if (val && typeof val === 'object' && prop in (val as Record<string, unknown>)) {
      return String((val as Record<string, unknown>)[prop]);
    }
    return '0';
  });

  // Replace params.X references
  expr = expr.replace(/params\.(\w+)/g, (_, key) => {
    return String(params[key] ?? 0);
  });

  // Replace state.X references
  expr = expr.replace(/state\.(\w+)/g, (_, key) => {
    return String((state as unknown as Record<string, unknown>)[key] ?? 0);
  });

  // Evaluate the simple math expression safely
  try {
    // Only allow numbers, operators, decimals, and spaces
    const sanitized = expr.replace(/[^0-9+\-*/.() ]/g, '');
    return Function(`"use strict"; return (${sanitized})`)() as number;
  } catch {
    return 0;
  }
}

/** Apply a computed value to a state path (supports dot notation and {param} interpolation) */
function applyToState(
  state: GameState,
  path: string,
  value: number,
  params: Record<string, unknown>
) {
  // Replace {params.X} in path with actual param values
  const resolvedPath = path.replace(/\{params\.(\w+)\}/g, (_, key) => String(params[key] ?? ''));

  const parts = resolvedPath.split('.');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let target: Record<string, any> = state as any;

  for (let i = 0; i < parts.length - 1; i++) {
    if (!(parts[i] in target) || target[parts[i]] === null || target[parts[i]] === undefined) {
      target[parts[i]] = {};
    }
    target = target[parts[i]] as Record<string, unknown>;
  }

  const lastKey = parts[parts.length - 1];
  const current = (target[lastKey] as number) || 0;

  // Effects are additive by default (expression starts with + or -)
  if (typeof value === 'number') {
    target[lastKey] = round(current + value);
  }
}

// --- Cost estimation (for UI previews) ---

/**
 * Estimate the cash and energy cost of a decision without mutating state.
 * Returns approximate values by evaluating effect expressions.
 */
export function estimateDecisionCost(
  action: { effects: Record<string, string>; params: Record<string, unknown> },
  params: Record<string, unknown>,
  state: GameState
): { cashCost: number; energyCost: number } {
  let cashCost = 0;
  let energyCost = 0;

  // Create a dummy RNG that returns average values for estimation
  const dummyRng: SeededRandom = {
    random: () => 0.5,
    between: (min: number, max: number) => (min + max) / 2,
    intBetween: (min: number, max: number) => Math.round((min + max) / 2),
    chance: () => false,
    pick: <T>(arr: T[]) => arr[0],
    weighted: <T extends string>(dist: Record<T, number>) => Object.keys(dist)[0] as T,
    noisy: (val: number) => val,
  };

  for (const [path, expression] of Object.entries(action.effects)) {
    const value = evaluateEffect(expression, params, state, dummyRng);
    if (path === 'cash' || path.startsWith('cash')) {
      cashCost += value; // negative = cost
    } else if (path === 'founder_energy' || path.startsWith('founder_energy')) {
      energyCost += value; // negative = cost
    }
  }

  return { cashCost: Math.abs(cashCost), energyCost: Math.abs(energyCost) };
}

// --- Weekly simulation ---

function simulateWeek(state: GameState, config: ScenarioConfig, week: number, rng: SeededRandom) {
  // Only simulate sales if we have products and channels
  if (state.product_lines.length === 0) return;

  // Calculate total traffic from active channels
  let totalVisitors = 0;
  for (const [channelId, channelState] of Object.entries(state.distribution_channels)) {
    if (!channelState.active || channelState.budget <= 0) continue;

    const channelConfig = config.distribution_channels.find(c => c.id === channelId);
    if (!channelConfig) continue;

    const { base_cpm = 10, base_ctr = 0.02, base_conversion = 0.01, noise = 0.3 } = channelConfig.performance_model;

    const impressions = (channelState.budget / (base_cpm / 1000));
    const clicks = impressions * rng.noisy(base_ctr, noise);
    const visitors = Math.max(0, Math.round(clicks));

    channelState.impressions += impressions;
    channelState.clicks += clicks;
    totalVisitors += visitors;
  }

  // Organic traffic based on brand awareness + baseline from having a storefront
  const storefrontBonus = state.sales_channel ? 5 : 0;
  totalVisitors += Math.round((state.brand_awareness + storefrontBonus) * rng.between(0.5, 1.5));

  // Calculate conversions
  const baseConversion = 0.015 * (state.website_quality / 50); // website quality affects conversion
  const conversionRate = rng.noisy(baseConversion, 0.3);
  const purchases = Math.round(totalVisitors * clamp(conversionRate, 0, 0.1));

  if (purchases > 0) {
    // Distribute purchases across product lines (weighted by price/attractiveness)
    for (const product of state.product_lines) {
      const productPurchases = Math.max(1, Math.round(purchases / state.product_lines.length * rng.between(0.5, 1.5)));
      const available = state.inventory[product.id] || 0;
      const actualSold = Math.min(productPurchases, available);

      if (actualSold > 0) {
        state.inventory[product.id] = (state.inventory[product.id] || 0) - actualSold;
        state.units_sold[product.id] = (state.units_sold[product.id] || 0) + actualSold;

        const revenue = actualSold * product.retail_price;
        state.cash += revenue;
        state.total_revenue += revenue;
        state.revenue_history.push(revenue);

        // Returns (delayed effect — simplified here)
        const returns = Math.round(actualSold * rng.noisy(0.08, 0.5));
        state.return_rate = returns / Math.max(actualSold, 1);
      }
    }

    // Update avg order value
    if (state.revenue_history.length > 0) {
      const recentRevenue = state.revenue_history.slice(-4);
      state.avg_order_value = recentRevenue.reduce((a, b) => a + b, 0) / recentRevenue.length / Math.max(purchases, 1);
    }
  }

  // Brand awareness grows slowly with activity
  state.brand_awareness = clamp(state.brand_awareness + rng.between(0, 0.5), 0, 100);

  // Process pending supplier deliveries
  state.pending_deliveries = state.pending_deliveries.filter(delivery => {
    if (delivery.arrives_week <= week) {
      state.inventory[delivery.sku_id] = (state.inventory[delivery.sku_id] || 0) + delivery.units;
      return false;
    }
    return true;
  });
}

// --- Competitors ---

function updateCompetitors(state: GameState, config: ScenarioConfig, week: number, rng: SeededRandom) {
  for (const competitor of config.competitors) {
    const compState = state.competitor_states[competitor.id];
    if (!compState || !compState.is_alive) continue;

    // Check for funding events
    const fundingProb = competitor.behavior_model.funding_probability_by_week;
    for (const [w, prob] of Object.entries(fundingProb)) {
      if (week === parseInt(w) && rng.chance(prob as number)) {
        compState.visible_actions.push(`Raised a significant funding round`);
        compState.perceived_strength = 'strong';
      }
    }

    // Check for shutdown
    const shutdownProb = competitor.behavior_model.shutdown_probability_by_week;
    for (const [w, prob] of Object.entries(shutdownProb)) {
      if (week === parseInt(w) && rng.chance(prob as number)) {
        compState.is_alive = false;
        compState.visible_actions.push('Shut down operations');
      }
    }

    // Periodic competitor actions
    if (week % 4 === 0 && compState.is_alive) {
      const actions = [
        'Launched a new product line',
        'Increased social media presence',
        'Ran a major sale event',
        'Partnered with an influencer',
        'Expanded to a new channel',
        'Updated their branding',
      ];
      compState.visible_actions.push(rng.pick(actions));
      // Keep only last 5 actions visible
      if (compState.visible_actions.length > 5) {
        compState.visible_actions = compState.visible_actions.slice(-5);
      }
    }
  }
}

// --- Events ---

function checkEvents(state: GameState, config: ScenarioConfig, week: number, rng: SeededRandom): EventConfig[] {
  const fired: EventConfig[] = [];

  for (const event of config.events) {
    if (event.trigger.type === 'scheduled' && event.trigger.week === week) {
      fired.push(event);
    } else if (event.trigger.type === 'random') {
      const { probability_per_week, earliest_week, latest_week } = event.trigger;
      if (week >= earliest_week && (!latest_week || week <= latest_week)) {
        if (rng.chance(probability_per_week)) {
          fired.push(event);
        }
      }
    } else if (event.trigger.type === 'conditional') {
      // Simple condition checking — evaluate against state
      try {
        const conditionMet = evaluateCondition(event.trigger.condition, state);
        if (conditionMet && rng.chance(event.trigger.probability)) {
          fired.push(event);
        }
      } catch {
        // Skip malformed conditions
      }
    }
  }

  return fired;
}

function evaluateCondition(condition: string, state: GameState): boolean {
  // Replace state.X references with actual values
  const expr = condition.replace(/state\.(\w+)/g, (_, key) => {
    return JSON.stringify((state as unknown as Record<string, unknown>)[key] ?? 0);
  });

  try {
    return Function(`"use strict"; return (${expr})`)() as boolean;
  } catch {
    return false;
  }
}

function applyEventEffects(state: GameState, event: EventConfig, rng: SeededRandom) {
  const effects = event.effects;

  if ('duration_weeks' in effects && typeof effects.duration_weeks === 'number') {
    // Create a timed effect
    for (const [key, value] of Object.entries(effects)) {
      if (key === 'duration_weeks' || key === 'narrative_prompt_context') continue;
      if (typeof value === 'number') {
        state.active_effects.push({
          id: `${event.id}_${key}`,
          source_event: event.id,
          modifier_key: key,
          modifier_value: value,
          expires_week: state.weeks_elapsed + (effects.duration_weeks as number),
        });
      }
    }
  } else {
    // Immediate effects
    for (const [key, value] of Object.entries(effects)) {
      if (typeof value === 'number' && key in state) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const s = state as any;
        s[key] = (s[key] as number || 0) + value;
      }
    }
  }
}

// --- Metrics ---

function calculateMetrics(state: GameState, _config: ScenarioConfig) {
  const m = state.metrics;

  // Burn rate (weekly costs)
  const weeklyCosts = state.hired_members.reduce((sum, h) => sum + h.weekly_cost, 0);
  const channelSpend = Object.values(state.distribution_channels).reduce((sum, c) => sum + (c.active ? c.budget : 0), 0);
  m.burn_rate = round((weeklyCosts + channelSpend) * 4.33); // monthly

  // Runway
  m.runway_months = m.burn_rate > 0 ? round(state.cash / m.burn_rate, 1) : 999;

  // Revenue metrics (last 4 weeks)
  const last4 = state.revenue_history.slice(-4);
  const prev4 = state.revenue_history.slice(-8, -4);
  const recentRevenue = last4.reduce((a, b) => a + b, 0);
  const prevRevenue = prev4.reduce((a, b) => a + b, 0);
  m.mrr = round(recentRevenue * 4.33 / 4); // extrapolate weekly to monthly

  m.growth_rate = prevRevenue > 0 ? round((recentRevenue - prevRevenue) / prevRevenue, 3) : 0;

  // CAC by channel
  for (const [channelId, ch] of Object.entries(state.distribution_channels)) {
    if (ch.purchases > 0) {
      m.cac_by_channel[channelId] = round(ch.total_spend / ch.purchases);
    }
  }

  // Conversion rate
  const totalClicks = Object.values(state.distribution_channels).reduce((s, c) => s + c.clicks, 0);
  const totalPurchases = Object.values(state.distribution_channels).reduce((s, c) => s + c.purchases, 0);
  m.conversion_rate = totalClicks > 0 ? round(totalPurchases / totalClicks, 4) : 0;

  // Gross margin
  const totalUnitsSold = Object.values(state.units_sold).reduce((a, b) => a + b, 0);
  const totalCOGS = state.product_lines.reduce((sum, p) => {
    const sold = state.units_sold[p.id] || 0;
    return sum + sold * p.unit_cost;
  }, 0);
  m.gross_margin = state.total_revenue > 0 ? round((state.total_revenue - totalCOGS) / state.total_revenue, 3) : 0;

  // LTV (simple: avg revenue per customer * estimated repeat rate)
  m.ltv = totalUnitsSold > 0
    ? round(state.total_revenue / totalUnitsSold * (1 + state.repeat_purchase_rate))
    : 0;

  // LTV:CAC
  const avgCAC = Object.values(m.cac_by_channel);
  const overallCAC = avgCAC.length > 0 ? avgCAC.reduce((a, b) => a + b, 0) / avgCAC.length : 0;
  m.ltv_cac_ratio = overallCAC > 0 ? round(m.ltv / overallCAC, 2) : 0;

  // Burn multiple
  const netNewRevenue = recentRevenue - prevRevenue;
  m.burn_multiple = netNewRevenue > 0 ? round(m.burn_rate / (netNewRevenue * 4.33), 2) : 999;
}

// --- Weekly costs ---

function deductWeeklyCosts(state: GameState) {
  let weeklyCost = 0;

  // Team salaries
  for (const member of state.hired_members) {
    weeklyCost += member.weekly_cost;
  }

  // Channel spend
  for (const ch of Object.values(state.distribution_channels)) {
    if (ch.active) {
      weeklyCost += ch.budget;
      ch.total_spend += ch.budget;
    }
  }

  state.cash = round(state.cash - weeklyCost);
}

// --- Phase helpers ---

export function getCurrentPhase(config: ScenarioConfig, week: number): PhaseConfig | null {
  return config.phases.find(p => week >= p.week_start && week <= p.week_end) ?? null;
}

function getPhaseForWeek(config: ScenarioConfig, week: number): PhaseConfig | null {
  return config.phases.find(p => week >= p.week_start && week <= p.week_end) ?? null;
}

/** Create the initial game state from founding choices */
export function createInitialState(
  choices: import('@/types/game').FoundingChoices,
  config: ScenarioConfig
): GameState {
  const state: GameState = {
    cash: config.settings.fixed_starting_capital,
    revenue_history: [],
    total_revenue: 0,
    founder_energy: 100,
    weeks_elapsed: 0,
    interviews_completed: {},
    interview_quality_score: 0,
    signal_clarity: 0,
    hypotheses: [],
    network_connections: [],
    advisor_trust: 50,
    aesthetic_direction: '',
    price_tier: '',
    brand_angle: '',
    product_lines: [],
    inventory: {},
    dead_stock: {},
    units_sold: {},
    return_rate: 0,
    avg_order_value: 0,
    repeat_purchase_rate: 0,
    brand_awareness: 0,
    brand_reputation: 50,
    website_quality: 10,
    social_followers: 0,
    email_list_size: 0,
    distribution_channels: {},
    ambassador_program: {
      level: 0, count: 0, recruitment_rate: 0, sales_volume: 0,
      churn: 0, inventory_burden: 0, sentiment: 70, regulatory_risk: 0,
    },
    hired_members: [],
    team_morale: 80,
    equity_table: {
      founder: choices.has_cofounder ? 60 : 100,
      cofounder: choices.has_cofounder ? 40 : undefined,
      investors: {},
      option_pool: 0,
    },
    total_raised: 0,
    investor_interest: 'cold',
    suppliers: {},
    pending_deliveries: [],
    competitor_states: {},
    active_effects: [],
    ethical_decisions: [],
    operational_debt: 0,
    supplier_reliability: {},
    metrics: {
      burn_rate: 0, runway_months: 999, conversion_rate: 0,
      cac_by_channel: {}, ltv: 0, ltv_cac_ratio: 0, gross_margin: 0,
      mrr: 0, growth_rate: 0, burn_multiple: 999,
    },
    sales_channel: '',
    brand_name: '',
    photography_quality: 10,
    purchased_reports: [],
  };

  // Apply founder background bonuses
  switch (choices.founder_background) {
    case 'design':
      state.website_quality = 30;
      state.photography_quality = 25;
      break;
    case 'business':
      state.advisor_trust = 65;
      break;
    case 'marketing':
      state.social_followers = 500;
      state.brand_awareness = 5;
      break;
    case 'technical':
      state.website_quality = 40;
      break;
  }

  // Apply starting network
  switch (choices.starting_network) {
    case 'fashion':
      state.network_connections = ['fashion_advisor', 'supplier_contact'];
      break;
    case 'tech':
      state.network_connections = ['tech_mentor'];
      state.website_quality += 10;
      break;
    case 'college':
      state.network_connections = ['college_friends'];
      state.social_followers += 200;
      break;
    case 'none':
      break;
  }

  // Initialize competitor states from config
  for (const comp of config.competitors) {
    state.competitor_states[comp.id] = {
      name: comp.name,
      visible_actions: [`${comp.name} is operating in the market`],
      perceived_strength: 'moderate',
      is_alive: true,
    };
  }

  return state;
}
