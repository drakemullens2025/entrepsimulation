'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { GameState, EthicalDecision } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';
import type { ScoreResult } from '@/lib/engine/scoring';
import { formatCurrency, formatPercent } from '@/lib/engine/utils';

interface ResultsViewProps {
  session: {
    id: string;
    current_week: number;
    status: string;
    founding_choices: Record<string, unknown>;
  };
  state: GameState;
  score: ScoreResult | null;
  turns: Array<{
    week: number;
    phase: string;
    decisions: unknown[];
    journal_entry: string;
    events_fired: unknown[];
  }>;
  config: ScenarioConfig | null;
}

export function ResultsView({ session, state, score, turns, config }: ResultsViewProps) {
  const gradeColor: Record<string, string> = {
    'A': 'text-green-400',
    'B+': 'text-green-400',
    'B': 'text-blue-400',
    'C+': 'text-blue-400',
    'C': 'text-amber-400',
    'D': 'text-amber-400',
    'F': 'text-red-400',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl font-bold text-zinc-100">
          {session.status === 'quit' ? 'You Shut Down' : 'Simulation Complete'}
        </h1>
        <p className="text-zinc-400">
          {session.current_week - 1} weeks completed | {state.brand_name || 'Your Brand'}
        </p>
        {score && (
          <div className="flex items-center justify-center gap-4 mt-4">
            <div className={`text-6xl font-bold ${gradeColor[score.grade] || 'text-zinc-300'}`}>
              {score.grade}
            </div>
            <div className="text-left">
              <div className="text-2xl font-semibold text-zinc-200">{score.total}/100</div>
              <p className="text-sm text-zinc-500">Overall Score</p>
            </div>
          </div>
        )}
      </div>

      {score && <p className="text-center text-zinc-400">{score.summary}</p>}

      <Tabs defaultValue="scorecard">
        <TabsList className="bg-zinc-800 border-zinc-700 w-full justify-start">
          <TabsTrigger value="scorecard" className="data-[state=active]:bg-zinc-700">Scorecard</TabsTrigger>
          <TabsTrigger value="financials" className="data-[state=active]:bg-zinc-700">Financials</TabsTrigger>
          <TabsTrigger value="ethical" className="data-[state=active]:bg-zinc-700">Ethical Map</TabsTrigger>
          <TabsTrigger value="journal" className="data-[state=active]:bg-zinc-700">Journal</TabsTrigger>
        </TabsList>

        {/* Scorecard */}
        <TabsContent value="scorecard" className="space-y-4">
          {score && (
            <>
              <ScoreCategoryCard
                title="Financial Performance"
                score={score.financial.score}
                weight={score.financial.weight}
                details={score.financial.details}
                color="blue"
              />
              <ScoreCategoryCard
                title="Operational Health"
                score={score.operational.score}
                weight={score.operational.weight}
                details={score.operational.details}
                color="green"
              />
              <ScoreCategoryCard
                title="Strategic Quality"
                score={score.strategic.score}
                weight={score.strategic.weight}
                details={score.strategic.details}
                color="purple"
              />
              <ScoreCategoryCard
                title="Ethical Decisions"
                score={score.ethical.score}
                weight={score.ethical.weight}
                details={score.ethical.details}
                color="amber"
              />
            </>
          )}
        </TabsContent>

        {/* Financials */}
        <TabsContent value="financials" className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard label="Total Revenue" value={formatCurrency(state.total_revenue)} />
            <MetricCard label="Final Cash" value={formatCurrency(state.cash)} />
            <MetricCard label="Total Raised" value={formatCurrency(state.total_raised)} />
            <MetricCard label="Gross Margin" value={formatPercent(state.metrics.gross_margin)} />
            <MetricCard label="MRR" value={formatCurrency(state.metrics.mrr)} />
            <MetricCard label="LTV:CAC" value={`${state.metrics.ltv_cac_ratio}x`} />
            <MetricCard label="Burn Rate" value={formatCurrency(state.metrics.burn_rate)} subtitle="monthly" />
            <MetricCard label="Products" value={String(state.product_lines.length)} />
          </div>

          <Card className="border-zinc-800 bg-zinc-900">
            <CardHeader>
              <CardTitle className="text-base text-zinc-300">Equity Table</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <EquityRow label="Founder" value={state.equity_table.founder} />
              {state.equity_table.cofounder && (
                <EquityRow label="Co-founder" value={state.equity_table.cofounder} />
              )}
              {Object.entries(state.equity_table.investors).map(([name, pct]) => (
                <EquityRow key={name} label={name.replace(/_/g, ' ')} value={pct} />
              ))}
              {state.equity_table.option_pool > 0 && (
                <EquityRow label="Option Pool" value={state.equity_table.option_pool} />
              )}
            </CardContent>
          </Card>

          {/* Revenue chart (simple bar representation) */}
          {state.revenue_history.length > 0 && (
            <Card className="border-zinc-800 bg-zinc-900">
              <CardHeader>
                <CardTitle className="text-base text-zinc-300">Weekly Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end gap-0.5 h-32">
                  {state.revenue_history.map((rev, i) => {
                    const maxRev = Math.max(...state.revenue_history, 1);
                    const height = (rev / maxRev) * 100;
                    return (
                      <div
                        key={i}
                        className="flex-1 bg-blue-500/60 hover:bg-blue-500 rounded-t transition-colors min-w-[2px]"
                        style={{ height: `${Math.max(height, 1)}%` }}
                        title={`Week ${i + 1}: $${rev.toLocaleString()}`}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-xs text-zinc-600 mt-1">
                  <span>Week 1</span>
                  <span>Week {state.revenue_history.length}</span>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Ethical Map */}
        <TabsContent value="ethical" className="space-y-4">
          {state.ethical_decisions.length === 0 ? (
            <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
              <CardContent className="py-8 text-center">
                <p className="text-zinc-500">No ethical dilemmas were encountered.</p>
              </CardContent>
            </Card>
          ) : (
            <>
              <p className="text-sm text-zinc-400">
                Every ethical decision you made, in order. Shortcuts sometimes work — but what was the human cost?
              </p>
              {state.ethical_decisions.map((decision, i) => (
                <EthicalDecisionCard key={i} decision={decision} config={config} />
              ))}
            </>
          )}
        </TabsContent>

        {/* Journal */}
        <TabsContent value="journal" className="space-y-3">
          {turns.filter(t => t.journal_entry).length === 0 ? (
            <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
              <CardContent className="py-8 text-center">
                <p className="text-zinc-500">No journal entries were written.</p>
              </CardContent>
            </Card>
          ) : (
            turns.filter(t => t.journal_entry).map((turn) => (
              <Card key={turn.week} className="border-zinc-800 bg-zinc-900">
                <CardContent className="py-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">
                      Week {turn.week}
                    </Badge>
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                      {turn.phase}
                    </Badge>
                  </div>
                  <p className="text-sm text-zinc-300 whitespace-pre-wrap">{turn.journal_entry}</p>
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      <div className="text-center">
        <Link href="/student">
          <Button variant="outline" className="border-zinc-700 text-zinc-300">
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}

function ScoreCategoryCard({
  title,
  score,
  weight,
  details,
  color,
}: {
  title: string;
  score: number;
  weight: number;
  details: Record<string, number>;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    blue: 'text-blue-400',
    green: 'text-green-400',
    purple: 'text-purple-400',
    amber: 'text-amber-400',
  };

  return (
    <Card className="border-zinc-800 bg-zinc-900">
      <CardContent className="py-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-medium text-zinc-300">{title}</h3>
            <p className="text-xs text-zinc-600">Weight: {Math.round(weight * 100)}%</p>
          </div>
          <span className={`text-2xl font-bold ${colorClasses[color]}`}>{score}</span>
        </div>
        <Progress value={score} className="h-2 mb-3" />
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(details).map(([key, value]) => (
            <div key={key} className="flex justify-between text-xs">
              <span className="text-zinc-500">{key.replace(/_/g, ' ')}</span>
              <span className="text-zinc-400">{value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MetricCard({ label, value, subtitle }: { label: string; value: string; subtitle?: string }) {
  return (
    <Card className="border-zinc-800 bg-zinc-900">
      <CardContent className="py-4 text-center">
        <div className="text-lg font-semibold text-zinc-200">{value}</div>
        <div className="text-xs text-zinc-500">{label}</div>
        {subtitle && <div className="text-xs text-zinc-600">{subtitle}</div>}
      </CardContent>
    </Card>
  );
}

function EquityRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-zinc-400 capitalize">{label}</span>
      <div className="flex items-center gap-2">
        <div className="w-32 bg-zinc-800 rounded-full h-2">
          <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${value}%` }} />
        </div>
        <span className="text-sm font-medium text-zinc-300 w-12 text-right">{Math.round(value)}%</span>
      </div>
    </div>
  );
}

function EthicalDecisionCard({ decision, config }: { decision: EthicalDecision; config: ScenarioConfig | null }) {
  const isEthical = decision.choice_id === 'honest' ||
    decision.choice_id === 'organic_only' ||
    decision.choice_id === 'respect_boundaries' ||
    decision.choice_id === 'split_difference';

  // Find the dilemma name from config
  let dilemmaName = decision.dilemma_id.replace(/_/g, ' ');
  if (config) {
    for (const phase of config.phases) {
      if (phase.ethical_dilemma?.id === decision.dilemma_id) {
        dilemmaName = phase.ethical_dilemma.name;
        break;
      }
    }
  }

  return (
    <Card className={`border-zinc-800 ${isEthical ? 'bg-green-950/10 border-green-900/30' : 'bg-red-950/10 border-red-900/30'}`}>
      <CardContent className="py-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-400">
                Week {decision.week} — {decision.phase}
              </Badge>
              <Badge variant="outline" className={`text-xs ${isEthical ? 'border-green-800 text-green-400' : 'border-red-800 text-red-400'}`}>
                {isEthical ? 'Ethical' : 'Shortcut'}
              </Badge>
            </div>
            <h4 className="text-sm font-medium text-zinc-200">{dilemmaName}</h4>
            <p className="text-sm text-zinc-400 mt-1">
              Choice: <span className="text-zinc-300">{decision.choice_id.replace(/_/g, ' ')}</span>
            </p>
            {decision.consequence_description && (
              <p className="text-xs text-zinc-500 mt-1">{decision.consequence_description}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
