'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { GameState } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';
import { formatCurrency, formatPercent } from '@/lib/engine/utils';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

interface StateDashboardProps {
  state: GameState;
  config: ScenarioConfig;
  phase: string;
  week: number;
}

export function StateDashboard({ state, config, phase, week }: StateDashboardProps) {
  function getQualitativeLabel(key: string, value: number): string {
    const vis = config.state_visibility[key];
    if (!vis?.qualitative_labels) return String(Math.round(value));

    for (const [range, label] of Object.entries(vis.qualitative_labels)) {
      const [min, max] = range.split('-').map(Number);
      if (value >= min && value <= max) return label;
    }
    return String(Math.round(value));
  }

  function isVisible(key: string): boolean {
    const vis = config.state_visibility[key];
    if (!vis) return true;
    if (!vis.visible) {
      if (vis.reveal_in_phase && vis.reveal_in_phase === phase) return true;
      return false;
    }
    return true;
  }

  // Revenue chart data
  const revenueData = state.revenue_history.map((rev, i) => ({
    week: i + 1,
    revenue: Math.round(rev),
  }));

  // Cash projection data (simple: current cash minus burn per period)
  const hasRevenue = state.revenue_history.length > 0;

  return (
    <div className="space-y-4">
      {/* Key Metrics */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
            Key Metrics
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <MetricRow label="Cash" value={formatCurrency(state.cash)} highlight />

          {/* Energy gauge */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm text-zinc-400">Founder Energy</span>
              <span className={`text-sm font-medium ${
                state.founder_energy > 60 ? 'text-green-400' : state.founder_energy > 30 ? 'text-amber-400' : 'text-red-400'
              }`}>
                {getQualitativeLabel('founder_energy', state.founder_energy)}
              </span>
            </div>
            <div className="w-full bg-zinc-800 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  state.founder_energy > 60 ? 'bg-green-500' : state.founder_energy > 30 ? 'bg-amber-500' : 'bg-red-500'
                }`}
                style={{ width: `${state.founder_energy}%` }}
              />
            </div>
          </div>

          {state.metrics.burn_rate > 0 && (
            <>
              <Separator className="bg-zinc-800" />
              <MetricRow label="Monthly Burn" value={formatCurrency(state.metrics.burn_rate)} />
              {/* Runway visual bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Runway</span>
                  <span className={`text-sm font-medium ${
                    state.metrics.runway_months < 3 ? 'text-red-400' :
                    state.metrics.runway_months < 6 ? 'text-amber-400' : 'text-zinc-300'
                  }`}>
                    {state.metrics.runway_months < 100 ? `${state.metrics.runway_months} mo` : '∞'}
                  </span>
                </div>
                {state.metrics.runway_months < 100 && (
                  <div className="w-full bg-zinc-800 rounded-full h-1.5">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        state.metrics.runway_months < 3 ? 'bg-red-500' :
                        state.metrics.runway_months < 6 ? 'bg-amber-500' : 'bg-green-500'
                      }`}
                      style={{ width: `${Math.min(100, (state.metrics.runway_months / 12) * 100)}%` }}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Revenue Chart (Phase 2+) */}
      {hasRevenue && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
              Revenue Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={revenueData}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="oklch(0.65 0.15 145)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="oklch(0.65 0.15 145)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="week" tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} />
                  <YAxis tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} width={40} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                    labelStyle={{ color: '#a1a1aa' }}
                    itemStyle={{ color: '#4ade80' }}
                    formatter={(value) => [formatCurrency(Number(value)), 'Revenue']}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="oklch(0.65 0.15 145)"
                    fill="url(#revenueGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Discovery phase specific */}
      {phase === 'discovery' && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
              Discovery Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <MetricRow
              label="Interviews"
              value={String(Object.values(state.interviews_completed).reduce((a, b) => a + b, 0))}
            />
            {Object.entries(state.interviews_completed).map(([segment, count]) => (
              <MetricRow
                key={segment}
                label={`  ${segment.replace(/_/g, ' ')}`}
                value={String(count)}
                subtle
              />
            ))}
            <MetricRow
              label="Network"
              value={`${state.network_connections.length} connections`}
            />
          </CardContent>
        </Card>
      )}

      {/* Revenue metrics (Phase 2+) */}
      {(phase === 'mvp' || phase === 'pivot' || phase === 'scale') && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
              Revenue & Sales
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <MetricRow label="Total Revenue" value={formatCurrency(state.total_revenue)} highlight />
            <MetricRow label="MRR" value={formatCurrency(state.metrics.mrr)} />
            <MetricRow label="Growth Rate" value={formatPercent(state.metrics.growth_rate)} />
            <MetricRow label="Gross Margin" value={formatPercent(state.metrics.gross_margin)} />
            <MetricRow label="AOV" value={formatCurrency(state.avg_order_value)} />
            {state.metrics.ltv_cac_ratio > 0 && (
              <MetricRow label="LTV:CAC" value={`${state.metrics.ltv_cac_ratio}x`} />
            )}
          </CardContent>
        </Card>
      )}

      {/* Channel Performance (Phase 2+) */}
      {Object.values(state.distribution_channels).some(ch => ch.active) && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
              Channel Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-28">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart
                  data={Object.entries(state.distribution_channels)
                    .filter(([, ch]) => ch.active)
                    .map(([id, ch]) => ({
                      name: id.replace(/_/g, ' ').slice(0, 10),
                      spend: Math.round(ch.total_spend),
                      revenue: Math.round(ch.total_revenue_attributed),
                    }))}
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis type="number" tick={{ fill: '#71717a', fontSize: 9 }} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fill: '#71717a', fontSize: 9 }} axisLine={false} width={65} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                    labelStyle={{ color: '#a1a1aa' }}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                  <Bar dataKey="spend" fill="#ef4444" name="Spend" radius={[0, 2, 2, 0]} />
                  <Bar dataKey="revenue" fill="#4ade80" name="Revenue" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Inventory (Phase 2+) */}
      {state.product_lines.length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
              Products & Inventory
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {state.product_lines.map((p) => (
              <div key={p.id} className="flex justify-between text-sm">
                <span className="text-zinc-300">{p.name}</span>
                <span className="text-zinc-500">{state.inventory[p.id] || 0} units</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Brand & Awareness */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
            Brand
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isVisible('brand_reputation') && (
            <MetricRow
              label="Reputation"
              value={getQualitativeLabel('brand_reputation', state.brand_reputation)}
            />
          )}
          <MetricRow label="Social Followers" value={state.social_followers.toLocaleString()} />
          <MetricRow label="Email List" value={state.email_list_size.toLocaleString()} />
          {isVisible('brand_awareness') && (
            <MetricRow label="Awareness" value={`${Math.round(state.brand_awareness)}/100`} />
          )}
          {isVisible('team_morale') && state.hired_members.length > 0 && (
            <MetricRow
              label="Team Morale"
              value={getQualitativeLabel('team_morale', state.team_morale)}
            />
          )}
        </CardContent>
      </Card>

      {/* Competitors */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
            Competitors
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.values(state.competitor_states).map((comp) => (
            <div key={comp.name} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-zinc-300">{comp.name}</span>
                <span className={`text-xs ${comp.is_alive ? 'text-zinc-500' : 'text-red-400'}`}>
                  {comp.is_alive ? comp.perceived_strength : 'Shut down'}
                </span>
              </div>
              {comp.is_alive && comp.visible_actions.length > 0 && (
                <p className="text-xs text-zinc-500">
                  {comp.visible_actions[comp.visible_actions.length - 1]}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricRow({
  label,
  value,
  highlight,
  color,
  subtle,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  color?: string;
  subtle?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={`text-sm ${subtle ? 'text-zinc-600' : 'text-zinc-400'}`}>{label}</span>
      <span
        className={`text-sm font-medium ${
          color || (highlight ? 'text-zinc-100' : 'text-zinc-300')
        }`}
      >
        {value}
      </span>
    </div>
  );
}
