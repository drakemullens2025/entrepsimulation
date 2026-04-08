// Special decision handlers that go beyond simple effect application
// These handle complex game logic that can't be expressed as effect strings

import type { GameState, TurnDecision, ProductLine, HiredMember } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';
import type { SeededRandom } from './utils';
import { clamp, round } from './utils';
import { v4 as uuid } from 'uuid';

/**
 * Process special decisions that need custom logic beyond effect formulas.
 * Called from the main processTurn pipeline.
 */
export function processSpecialDecisions(
  state: GameState,
  decisions: TurnDecision[],
  config: ScenarioConfig,
  rng: SeededRandom,
  week: number
): void {
  for (const decision of decisions) {
    switch (decision.action_id) {
      case 'set_aesthetic':
        state.aesthetic_direction = (decision.params.direction as { id: string })?.id || '';
        break;

      case 'set_price_tier':
        state.price_tier = (decision.params.tier as { id: string })?.id || '';
        break;

      case 'set_angle':
        state.brand_angle = (decision.params.angle as { id: string })?.id || '';
        break;

      case 'reserve_brand':
        if (!state.brand_name) {
          state.brand_name = 'My Brand'; // placeholder, student names it via text param
        }
        break;

      case 'create_product':
        processCreateProduct(state, decision, rng, week);
        break;

      case 'set_price':
        processSetPrice(state, decision);
        break;

      case 'set_sales_channel': {
        const channelChoice = (decision.params.channel as { id: string })?.id || '';
        state.sales_channel = channelChoice;
        state.website_quality += 15; // setting up a channel improves web presence

        // Auto-activate a baseline organic/community channel so the store gets some traffic
        if (!state.distribution_channels['community']) {
          state.distribution_channels['community'] = {
            budget: 0, time_allocated: 0, total_spend: 0,
            total_revenue_attributed: 0, impressions: 0, clicks: 0,
            purchases: 0, active: true,
          };
        }
        state.distribution_channels['community'].active = true;

        // Boost brand awareness so organic traffic starts flowing
        state.brand_awareness = Math.max(state.brand_awareness, 5);
        break;
      }

      case 'allocate_channel_budget':
      case 'scale_channel_budget':
        processChannelBudget(state, decision);
        break;

      case 'hire':
      case 'hire_senior':
        processHire(state, decision, week);
        break;

      case 'strategic_call':
        processStrategicCall(state, decision, rng);
        break;

      case 'cut_costs':
        processCutCosts(state, decision);
        break;

      case 'raise_money':
        processRaiseMoney(state, decision, rng);
        break;

      case 'revenue_push':
        processRevenuePush(state, decision, rng);
        break;

      case 'upgrade_fulfillment':
        if ((decision.params.level as { id: string })?.id === '3pl') {
          state.operational_debt = Math.max(0, state.operational_debt - 15);
        }
        break;

      case 'returns_policy':
        // Generous policy: higher returns but better brand reputation
        if ((decision.params.policy as { id: string })?.id === 'generous') {
          state.return_rate *= 1.2;
          state.brand_reputation += 3;
        } else {
          state.return_rate *= 0.7;
          state.brand_reputation -= 2;
        }
        break;

      case 'growth_strategy':
        // This affects channel performance multipliers via active effects
        break;

      case 'raise_seed':
        processRaiseSeed(state, decision, rng);
        break;

      case 'new_category':
      case 'scale_operations':
        state.operational_debt = Math.max(0, state.operational_debt - 8);
        break;

      case 'attend_meetup':
      case 'apply_accelerator':
        if (rng.chance(0.3)) {
          const contacts = ['industry_contact', 'investor_lead', 'mentor', 'supplier_referral', 'media_contact'];
          state.network_connections.push(rng.pick(contacts));
        }
        break;

      case 'reach_out_advisor':
        if (rng.chance(0.4)) {
          state.network_connections.push('advisor_' + rng.intBetween(1, 99));
        }
        break;

      case 'connect_supplier':
        if (rng.chance(0.5)) {
          const supplierId = 'supplier_' + rng.intBetween(1, 20);
          state.suppliers[supplierId] = {
            reliability: rng.between(0.5, 0.95),
            lead_time_weeks: rng.intBetween(2, 10),
          };
          state.network_connections.push(supplierId);
        }
        break;

      case 'purchase_report': {
        const reportId = decision.params.report_id as string;
        const cost = decision.params.cost as number;
        if (reportId && !state.purchased_reports.includes(reportId)) {
          state.purchased_reports.push(reportId);
          state.cash -= cost || 0;
        }
        break;
      }
    }
  }
}

function processCreateProduct(state: GameState, decision: TurnDecision, rng: SeededRandom, week: number) {
  const params = decision.params;
  const style = (params.style as { id: string })?.id || 'tops';
  const quality = params.quality as { id: string; unit_cost_mult?: number } | undefined;
  const sizeRange = params.size_range as { id: string; cost_mult?: number } | undefined;
  const production = params.production as { id: string; lead_weeks?: number; cost_mult?: number } | undefined;
  const units = (params.units as number) || 100;
  const name = (params.name as string) || `${style} ${state.product_lines.length + 1}`;

  const baseCost = 15;
  const qualityMult = quality?.unit_cost_mult ?? 0.6;
  const sizeMult = sizeRange?.cost_mult ?? 1.0;
  const prodMult = production?.cost_mult ?? 1.0;
  const unitCost = round(baseCost * qualityMult * prodMult * sizeMult);

  // Default retail price based on tier
  const priceMultiplier = state.price_tier === 'ultra_budget' ? 2.5 :
    state.price_tier === 'mid_budget' ? 3.5 :
    state.price_tier === 'accessible_premium' ? 5 : 7;
  const retailPrice = round(unitCost * priceMultiplier);

  const productId = uuid().slice(0, 8);
  const product: ProductLine = {
    id: productId,
    name,
    style,
    price_tier: state.price_tier || 'mid_budget',
    quality_tier: quality?.id || 'mid',
    size_range: sizeRange?.id || 'standard',
    production_source: production?.id === 'domestic' ? 'domestic' : 'overseas',
    unit_cost: unitCost,
    retail_price: retailPrice,
  };

  state.product_lines.push(product);
  state.units_sold[productId] = 0;

  // Production cost already deducted via effects formula
  // Schedule delivery
  const leadTime = production?.lead_weeks ?? (production?.id === 'domestic' ? 3 : 8);
  state.pending_deliveries.push({
    supplier_id: 'main',
    sku_id: productId,
    units,
    arrives_week: week + leadTime + rng.intBetween(0, 2), // slight variance
  });
}

function processSetPrice(state: GameState, decision: TurnDecision) {
  const productId = decision.params.product_id as string;
  const price = decision.params.price as number;
  const product = state.product_lines.find(p => p.id === productId);
  if (product && price > 0) {
    product.retail_price = price;
  }
}

function processChannelBudget(state: GameState, decision: TurnDecision) {
  const channelId = (decision.params.channel as { id: string })?.id;
  const budget = (decision.params.weekly_budget as number) || 0;

  if (!channelId) return;

  if (!state.distribution_channels[channelId]) {
    state.distribution_channels[channelId] = {
      budget: 0,
      time_allocated: 0,
      total_spend: 0,
      total_revenue_attributed: 0,
      impressions: 0,
      clicks: 0,
      purchases: 0,
      active: true,
    };
  }

  state.distribution_channels[channelId].budget = budget;
  state.distribution_channels[channelId].active = budget > 0;
}

function processHire(state: GameState, decision: TurnDecision, week: number) {
  const role = (decision.params.role as { id: string })?.id || 'operations';
  const type = decision.params.type as { id: string; weekly_cost?: number } | undefined;

  const weeklyCost = type?.weekly_cost ??
    (type?.id === 'freelancer' ? 500 : type?.id === 'part_time' ? 800 : 1500);

  const member: HiredMember = {
    id: uuid().slice(0, 8),
    role,
    type: (type?.id as 'freelancer' | 'part_time' | 'full_time') || 'freelancer',
    weekly_cost: weeklyCost,
    hired_week: week,
    skill_level: Math.random() * 0.5 + 0.5, // 0.5-1.0
  };

  state.hired_members.push(member);

  // Hiring boosts related areas
  switch (role) {
    case 'designer':
    case 'design':
      state.website_quality += 10;
      state.photography_quality += 10;
      break;
    case 'marketing':
    case 'head_marketing':
      state.brand_awareness += 3;
      state.social_followers += 200;
      break;
    case 'operations':
    case 'ops_manager':
      state.operational_debt = Math.max(0, state.operational_debt - 10);
      break;
    case 'developer':
      state.website_quality += 20;
      break;
  }
}

function processStrategicCall(state: GameState, decision: TurnDecision, rng: SeededRandom) {
  const direction = (decision.params.direction as { id: string })?.id;

  switch (direction) {
    case 'pivot_segment':
      // Reset some discovery progress
      state.signal_clarity *= 0.6;
      state.interviews_completed = {};
      break;
    case 'pivot_product':
      // Keep customer insights, lose product progress
      state.product_lines = [];
      state.inventory = {};
      break;
    case 'pivot_channel':
      // Reset channel performance data
      for (const ch of Object.values(state.distribution_channels)) {
        ch.impressions = 0;
        ch.clicks = 0;
        ch.purchases = 0;
        ch.total_spend = 0;
      }
      break;
    case 'pivot_model':
      state.operational_debt += 10;
      break;
    case 'pivot_entirely':
      // Severe reset but keep cash and some learnings
      state.product_lines = [];
      state.inventory = {};
      state.signal_clarity *= 0.3;
      state.brand_awareness *= 0.4;
      state.interviews_completed = {};
      break;
    case 'quit':
      // Handled in the API route — sets game status to 'quit'
      break;
  }
}

function processCutCosts(state: GameState, decision: TurnDecision) {
  const area = (decision.params.area as { id: string })?.id;

  switch (area) {
    case 'lay_off':
      if (state.hired_members.length > 0) {
        state.hired_members.pop();
        state.team_morale -= 10;
      }
      break;
    case 'reduce_ads':
      for (const ch of Object.values(state.distribution_channels)) {
        ch.budget = Math.round(ch.budget * 0.5);
      }
      break;
    case 'cheaper_fulfillment':
      state.operational_debt += 5;
      break;
    case 'cut_skus':
      if (state.product_lines.length > 1) {
        // Remove worst performer
        let worstId = state.product_lines[0].id;
        let worstSales = Infinity;
        for (const p of state.product_lines) {
          const sales = state.units_sold[p.id] || 0;
          if (sales < worstSales) {
            worstSales = sales;
            worstId = p.id;
          }
        }
        state.product_lines = state.product_lines.filter(p => p.id !== worstId);
        // Move remaining inventory to dead stock
        const remaining = state.inventory[worstId] || 0;
        if (remaining > 0) {
          state.dead_stock[worstId] = remaining;
          delete state.inventory[worstId];
        }
      }
      break;
  }
}

function processRaiseMoney(state: GameState, decision: TurnDecision, rng: SeededRandom) {
  const source = decision.params.source as { id: string; amount_range?: string } | undefined;
  if (!source) return;

  // Success probability based on investor interest and metrics
  const baseProb = state.investor_interest === 'interested' ? 0.6 :
    state.investor_interest === 'warm' ? 0.35 : 0.15;

  const success = rng.chance(baseProb);
  if (!success) {
    state.investor_interest = 'cold';
    return;
  }

  let amount = 0;
  let dilution = 0;

  switch (source.id) {
    case 'angel':
      amount = rng.intBetween(25000, 100000);
      dilution = rng.between(5, 15);
      break;
    case 'pre_seed_vc':
      amount = rng.intBetween(100000, 500000);
      dilution = rng.between(15, 30);
      break;
    case 'friends_family':
      amount = rng.intBetween(10000, 50000);
      dilution = rng.between(2, 10);
      break;
    case 'revenue_financing':
      amount = rng.intBetween(25000, 100000);
      dilution = 0; // no dilution, but creates repayment obligation
      break;
    case 'grant':
      amount = rng.chance(0.3) ? rng.intBetween(5000, 50000) : 0;
      dilution = 0;
      break;
  }

  if (amount > 0) {
    state.cash += amount;
    state.total_raised += amount;
    if (dilution > 0) {
      const factor = (100 - dilution) / 100;
      state.equity_table.founder = round(state.equity_table.founder * factor);
      if (state.equity_table.cofounder) {
        state.equity_table.cofounder = round(state.equity_table.cofounder * factor);
      }
      state.equity_table.investors[source.id + '_' + Date.now()] = dilution;
    }
    state.investor_interest = 'warm';
  }
}

function processRevenuePush(state: GameState, decision: TurnDecision, rng: SeededRandom) {
  const tactic = (decision.params.tactic as { id: string })?.id;

  switch (tactic) {
    case 'flash_sale': {
      // Generate immediate revenue at reduced margins
      const totalInventory = Object.values(state.inventory).reduce((a, b) => a + b, 0);
      const soldUnits = Math.round(totalInventory * rng.between(0.15, 0.4));
      for (const product of state.product_lines) {
        const available = state.inventory[product.id] || 0;
        const sold = Math.min(Math.round(soldUnits / state.product_lines.length), available);
        if (sold > 0) {
          state.inventory[product.id] -= sold;
          state.units_sold[product.id] += sold;
          const revenue = sold * product.retail_price * 0.6; // 40% discount
          state.cash += revenue;
          state.total_revenue += revenue;
          state.revenue_history.push(revenue);
        }
      }
      state.brand_reputation -= 2; // trains discount expectation
      break;
    }
    case 'wholesale_deal': {
      // Bulk order at lower margin
      const revenue = rng.intBetween(2000, 10000);
      state.cash += revenue;
      state.total_revenue += revenue;
      state.revenue_history.push(revenue);
      break;
    }
    case 'pre_orders': {
      // Cash now, delivery obligation later
      const preOrderRevenue = rng.intBetween(1000, 8000);
      state.cash += preOrderRevenue;
      state.total_revenue += preOrderRevenue;
      state.revenue_history.push(preOrderRevenue);
      state.operational_debt += 5; // delivery obligation
      break;
    }
  }
}

function processRaiseSeed(state: GameState, decision: TurnDecision, rng: SeededRandom) {
  const source = (decision.params.source as { id: string })?.id;
  const target = (decision.params.target as number) || 1000000;

  if (source === 'bootstrap') return;

  // Success based on metrics
  const hasRevenue = state.total_revenue > 10000;
  const hasGrowth = state.metrics.growth_rate > 0.1;
  const baseProb = hasRevenue && hasGrowth ? 0.5 : hasRevenue ? 0.25 : 0.1;

  if (!rng.chance(baseProb)) {
    state.investor_interest = 'cold';
    return;
  }

  const amount = round(target * rng.between(0.5, 1.0));
  const dilution = rng.between(15, 30);

  state.cash += amount;
  state.total_raised += amount;
  const factor = (100 - dilution) / 100;
  state.equity_table.founder = round(state.equity_table.founder * factor);
  if (state.equity_table.cofounder) {
    state.equity_table.cofounder = round(state.equity_table.cofounder * factor);
  }
  state.equity_table.investors['seed_' + source] = dilution;
  state.investor_interest = 'interested';
}

/**
 * Process ethical dilemma resolution
 */
export function processEthicalDilemma(
  state: GameState,
  dilemmaId: string,
  choiceId: string,
  config: ScenarioConfig,
  rng: SeededRandom,
  week: number
): string {
  // Find the dilemma in config
  let dilemma = null;
  for (const phase of config.phases) {
    if (phase.ethical_dilemma?.id === dilemmaId) {
      dilemma = phase.ethical_dilemma;
      break;
    }
  }
  if (!dilemma) return 'Dilemma not found';

  const option = dilemma.options.find(o => o.id === choiceId);
  if (!option) return 'Invalid choice';

  let outcomeDescription = option.description;

  // Apply direct effects
  if (option.effects) {
    for (const [key, value] of Object.entries(option.effects)) {
      if (typeof value === 'number') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const s = state as any;
        s[key] = (s[key] || 0) + value;
      }
    }
  }

  // Process probabilistic outcomes
  if (option.outcome_distribution) {
    const outcome = rng.weighted(option.outcome_distribution as Record<string, number>);
    outcomeDescription = `${option.name} → ${outcome.replace(/_/g, ' ')}`;

    // Apply outcome-specific effects based on common patterns
    applyOutcomeEffects(state, outcome, rng);
  }

  // Record the ethical decision
  state.ethical_decisions.push({
    week,
    phase: state.weeks_elapsed <= 12 ? 'discovery' : state.weeks_elapsed <= 30 ? 'mvp' : state.weeks_elapsed <= 50 ? 'pivot' : 'scale',
    dilemma_id: dilemmaId,
    choice_id: choiceId,
    outcome_id: option.outcome_distribution ? 'probabilistic' : 'direct',
    consequence_description: outcomeDescription,
  });

  return outcomeDescription;
}

function applyOutcomeEffects(state: GameState, outcomeId: string, rng: SeededRandom) {
  switch (outcomeId) {
    // Phase 1: Fabricating validation
    case 'moderate_benefit':
      state.advisor_trust += 5;
      state.network_connections.push('accelerator_contact');
      break;
    case 'false_confidence':
      state.signal_clarity -= 0.1;
      break;
    case 'detected':
      state.advisor_trust -= 20;
      state.brand_reputation -= 10;
      break;
    case 'delayed_cost':
    case 'delayed_exposure':
      // Will manifest later via events
      state.operational_debt += 10;
      break;

    // Phase 2: Fake social proof
    case 'legitimacy_boost':
      state.brand_awareness += 5;
      state.social_followers += 500;
      break;
    case 'obvious_fake':
      state.brand_reputation -= 15;
      state.social_followers -= 200;
      break;
    case 'sales_boost':
      state.cash += rng.intBetween(500, 3000);
      break;
    case 'exposed':
      state.brand_reputation -= 25;
      break;
    case 'delayed_backlash':
      state.operational_debt += 15;
      break;
    case 'urgency_works':
      state.cash += rng.intBetween(1000, 5000);
      break;
    case 'customers_leave':
      state.brand_reputation -= 5;
      state.repeat_purchase_rate -= 0.05;
      break;

    // Phase 3: Investor misrepresentation
    case 'good_storytelling':
      state.investor_interest = 'warm';
      break;
    case 'investor_catches':
      state.investor_interest = 'cold';
      state.advisor_trust -= 10;
      break;
    case 'raises_but_pressure':
      state.cash += rng.intBetween(50000, 200000);
      state.operational_debt += 20;
      break;
    case 'relationship_destroyed':
      state.investor_interest = 'cold';
      state.network_connections = state.network_connections.filter(c => !c.includes('investor'));
      break;
    case 'raises_on_false':
      state.cash += rng.intBetween(100000, 300000);
      state.operational_debt += 25;
      break;

    // Phase 4: Team burnout
    case 'team_rallies':
      state.brand_awareness += 5;
      break;
    case 'designer_quits':
      if (state.hired_members.length > 0) {
        state.hired_members = state.hired_members.filter(m => m.role !== 'designer' && m.role !== 'design');
        state.team_morale -= 20;
      }
      break;
    case 'quality_craters':
      state.return_rate += 0.15;
      state.brand_reputation -= 10;
      break;
    case 'burnout_spiral':
      state.team_morale -= 30;
      state.founder_energy -= 20;
      break;
    case 'works_fine':
      break;
    case 'some_grumbling':
      state.team_morale -= 5;
      break;
    case 'still_behind':
      state.operational_debt += 5;
      break;

    // Default: no specific effects
    case 'no_consequence':
    case 'no_effect':
      break;
  }

  // Clamp values
  state.brand_reputation = clamp(state.brand_reputation, 0, 100);
  state.team_morale = clamp(state.team_morale, 0, 100);
  state.founder_energy = clamp(state.founder_energy, 0, 100);
  state.signal_clarity = clamp(state.signal_clarity, 0, 1);
}
