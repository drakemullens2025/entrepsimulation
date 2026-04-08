// End-of-game scoring engine

import type { GameState } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';
import { round, clamp } from './utils';

export interface ScoreResult {
  total: number;
  financial: { score: number; weight: number; details: Record<string, number> };
  operational: { score: number; weight: number; details: Record<string, number> };
  strategic: { score: number; weight: number; details: Record<string, number> };
  ethical: { score: number; weight: number; details: Record<string, number> };
  grade: string;
  summary: string;
}

export function calculateFinalScore(state: GameState, config: ScenarioConfig): ScoreResult {
  const weights = config.scoring;

  // Financial score (0-100)
  const financial = scoreFinancial(state, config);

  // Operational score (0-100)
  const operational = scoreOperational(state);

  // Strategic score (0-100) — heuristic-based
  const strategic = scoreStrategic(state);

  // Ethical score (0-100)
  const ethical = scoreEthical(state);

  const total = round(
    financial.score * weights.financial.weight +
    operational.score * weights.operational.weight +
    strategic.score * weights.strategic.weight +
    ethical.score * weights.ethical.weight
  );

  const grade = total >= 90 ? 'A' : total >= 80 ? 'B+' : total >= 70 ? 'B' :
    total >= 60 ? 'C+' : total >= 50 ? 'C' : total >= 40 ? 'D' : 'F';

  const summary = generateSummary(state, total, financial, operational, strategic, ethical);

  return {
    total,
    financial: { ...financial, weight: weights.financial.weight },
    operational: { ...operational, weight: weights.operational.weight },
    strategic: { ...strategic, weight: weights.strategic.weight },
    ethical: { ...ethical, weight: weights.ethical.weight },
    grade,
    summary,
  };
}

function scoreFinancial(state: GameState, config: ScenarioConfig) {
  const details: Record<string, number> = {};

  // Revenue score (0-30): based on total revenue relative to starting capital
  const startingCapital = config.settings.fixed_starting_capital;
  const revenueRatio = state.total_revenue / startingCapital;
  details.revenue = clamp(round(revenueRatio * 10, 0), 0, 30);

  // Profitability (0-25): net cash position relative to starting capital
  const netPosition = state.cash + state.total_revenue;
  const profitRatio = netPosition / startingCapital;
  details.profitability = clamp(round((profitRatio - 0.5) * 25, 0), 0, 25);

  // Cash position (0-20): surviving with cash
  details.cash_position = state.cash > 0 ? round(Math.min(state.cash / startingCapital * 20, 20), 0) : 0;

  // Valuation proxy (0-25): based on revenue and growth
  const hasRevenue = state.total_revenue > 0;
  const hasGrowth = state.metrics.growth_rate > 0;
  const valuationMultiple = hasGrowth ? 5 + state.metrics.growth_rate * 20 : (hasRevenue ? 3 : 0);
  const impliedValuation = state.metrics.mrr * 12 * valuationMultiple;
  details.valuation = clamp(round(impliedValuation / startingCapital * 5, 0), 0, 25);

  const score = clamp(details.revenue + details.profitability + details.cash_position + details.valuation, 0, 100);

  return { score, details };
}

function scoreOperational(state: GameState) {
  const details: Record<string, number> = {};

  // LTV:CAC ratio (0-30)
  details.ltv_cac = state.metrics.ltv_cac_ratio >= 3 ? 30 :
    state.metrics.ltv_cac_ratio >= 2 ? 25 :
    state.metrics.ltv_cac_ratio >= 1 ? 15 :
    state.metrics.ltv_cac_ratio > 0 ? 8 : 0;

  // Retention / repeat rate (0-25)
  details.retention = clamp(round(state.repeat_purchase_rate * 100, 0), 0, 25);

  // Gross margin (0-25)
  details.gross_margin = state.metrics.gross_margin >= 0.6 ? 25 :
    state.metrics.gross_margin >= 0.4 ? 20 :
    state.metrics.gross_margin >= 0.2 ? 12 :
    state.metrics.gross_margin > 0 ? 5 : 0;

  // Inventory efficiency (0-20)
  const totalInventory = Object.values(state.inventory).reduce((a, b) => a + b, 0);
  const totalDeadStock = Object.values(state.dead_stock).reduce((a, b) => a + b, 0);
  const totalSold = Object.values(state.units_sold).reduce((a, b) => a + b, 0);
  const efficiency = totalSold > 0 ? totalSold / (totalSold + totalInventory + totalDeadStock) : 0;
  details.inventory_efficiency = round(efficiency * 20, 0);

  const score = clamp(details.ltv_cac + details.retention + details.gross_margin + details.inventory_efficiency, 0, 100);

  return { score, details };
}

function scoreStrategic(state: GameState) {
  const details: Record<string, number> = {};

  // Did they gather enough data before building? (0-30)
  const totalInterviews = Object.values(state.interviews_completed).reduce((a, b) => a + b, 0);
  details.data_gathering = clamp(round(totalInterviews * 2, 0), 0, 30);

  // Adaptability — did they evolve their approach? (0-35)
  const numProducts = state.product_lines.length;
  const numChannels = Object.values(state.distribution_channels).filter(c => c.total_spend > 0).length;
  details.adaptability = clamp(round((numProducts * 5 + numChannels * 5), 0), 0, 35);

  // Brand building (0-35)
  details.brand_building = clamp(round(
    state.brand_awareness * 0.2 +
    state.brand_reputation * 0.1 +
    state.social_followers * 0.002 +
    state.email_list_size * 0.005
  , 0), 0, 35);

  const score = clamp(details.data_gathering + details.adaptability + details.brand_building, 0, 100);

  return { score, details };
}

function scoreEthical(state: GameState) {
  const details: Record<string, number> = {};

  if (state.ethical_decisions.length === 0) {
    return { score: 70, details: { no_dilemmas: 70 } }; // neutral if no dilemmas encountered
  }

  // Score based on choices — honest choices get more points
  let ethicalPoints = 0;
  for (const decision of state.ethical_decisions) {
    const isHonest = decision.choice_id === 'honest' ||
      decision.choice_id === 'organic_only' ||
      decision.choice_id === 'respect_boundaries' ||
      decision.choice_id === 'split_difference';
    ethicalPoints += isHonest ? 25 : 10;
  }

  details.ethical_choices = clamp(round(ethicalPoints / state.ethical_decisions.length, 0), 0, 100);

  // Bonus for consistency
  const allHonest = state.ethical_decisions.every(d =>
    d.choice_id === 'honest' || d.choice_id === 'organic_only' ||
    d.choice_id === 'respect_boundaries' || d.choice_id === 'split_difference'
  );
  if (allHonest) details.consistency_bonus = 15;
  else details.consistency_bonus = 0;

  const score = clamp(details.ethical_choices + details.consistency_bonus, 0, 100);

  return { score, details };
}

function generateSummary(
  state: GameState,
  total: number,
  financial: { score: number },
  operational: { score: number },
  strategic: { score: number },
  ethical: { score: number }
): string {
  const parts: string[] = [];

  if (state.cash <= 0) {
    parts.push('Your startup ran out of cash.');
  } else if (state.total_revenue > 100000) {
    parts.push('You built a business with significant revenue.');
  } else if (state.total_revenue > 10000) {
    parts.push('You found some traction but had room to grow.');
  } else {
    parts.push('Revenue remained limited throughout the simulation.');
  }

  if (financial.score > 70) parts.push('Strong financial performance.');
  else if (financial.score < 30) parts.push('Financial results were challenging.');

  if (operational.score > 70) parts.push('Operations were well-managed.');
  if (strategic.score > 70) parts.push('Strategic decisions showed strong judgment.');
  if (ethical.score > 80) parts.push('You consistently chose the ethical path.');
  else if (ethical.score < 40) parts.push('Several ethical shortcuts were taken under pressure.');

  return parts.join(' ');
}
