'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useGameStore } from '@/lib/store/game-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { StateDashboard } from './state-dashboard';
import { DecisionForm } from './decision-form';
import { EthicalDilemma } from './ethical-dilemma';
import { NarrativeFeed } from './narrative-feed';
import { PhaseBriefing } from './phase-briefing';
import { MarketResearch } from './market-research';
import { formatCurrency } from '@/lib/engine/utils';
import { estimateDecisionCost } from '@/lib/engine';
import { toast } from 'sonner';
import type { ScenarioConfig, PhaseConfig, ActionConfig } from '@/types/scenario';
import type { GameState, NarrativeContent } from '@/types/game';

interface GameViewProps {
  session: {
    id: string;
    current_week: number;
    current_phase: string;
    status: string;
    state: GameState;
    founding_choices: Record<string, unknown>;
    random_seed: number;
  };
  scenarioConfig: ScenarioConfig | null;
  latestTurn: {
    narrative: NarrativeContent | null;
    processing_status: string;
    week: number;
    state_before?: GameState;
    state_after?: GameState;
  } | null;
  userId: string;
}

export function GameView({ session, scenarioConfig, latestTurn, userId }: GameViewProps) {
  const router = useRouter();
  const supabase = createClient();
  const store = useGameStore();
  const [activeTab, setActiveTab] = useState('decisions');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [pollingTurnId, setPollingTurnId] = useState<string | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Poll for narrative completion
  const stopPolling = useCallback(() => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setPollingTurnId(null);
  }, []);

  useEffect(() => {
    if (!pollingTurnId) return;

    pollIntervalRef.current = setInterval(async () => {
      const { data } = await supabase
        .from('turns')
        .select('processing_status')
        .eq('id', pollingTurnId)
        .single();

      if (data?.processing_status === 'complete' || data?.processing_status === 'error') {
        stopPolling();
        setActiveTab('narrative');
        router.refresh();
      }
    }, 2000);

    return () => stopPolling();
  }, [pollingTurnId, supabase, router, stopPolling]);

  if (!scenarioConfig) {
    return (
      <div className="text-center py-12">
        <p className="text-zinc-500">Scenario configuration not found.</p>
      </div>
    );
  }

  const currentPhase = scenarioConfig.phases.find(
    (p) => p.id === session.current_phase
  ) as PhaseConfig;

  const phaseIndex = scenarioConfig.phases.findIndex(p => p.id === session.current_phase);
  const totalPhases = scenarioConfig.phases.length;
  const previousPhase = phaseIndex > 0 ? scenarioConfig.phases[phaseIndex - 1] : null;

  const isGameOver = session.status === 'completed' || session.status === 'quit';
  const isOutOfMoney = session.state.cash <= 0;

  // Default to first category tab
  const effectiveCategory = activeCategory || currentPhase?.decision_categories[0]?.id || null;

  async function handleSubmitTurn() {
    if (store.pendingDecisions.length === 0) {
      toast.error('Make at least one decision before advancing');
      return;
    }

    store.setIsSubmitting(true);

    try {
      const response = await fetch('/api/turn/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: session.id,
          decisions: store.pendingDecisions,
          journal_entry: store.journalEntry,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to submit turn');
      }

      const result = await response.json();

      store.clearDecisions();
      toast.success(`${currentPhase?.name} phase complete!`);

      // Start polling for narrative instead of immediate refresh
      if (result.turn_id) {
        setPollingTurnId(result.turn_id);
      } else {
        router.refresh();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit turn');
    } finally {
      store.setIsSubmitting(false);
    }
  }

  const phaseProgress = ((phaseIndex + 1) / totalPhases) * 100;

  // Build action lookup from current phase categories
  const actionLookup: Record<string, ActionConfig> = {};
  if (currentPhase) {
    for (const cat of currentPhase.decision_categories) {
      for (const action of cat.actions) {
        actionLookup[action.id] = action;
      }
    }
  }

  // Calculate queued decision stats for summary panel using the real estimator
  const queuedByCategory: Record<string, number> = {};
  let totalQueuedCash = 0;
  let totalQueuedEnergy = 0;
  for (const d of store.pendingDecisions) {
    queuedByCategory[d.category_id] = (queuedByCategory[d.category_id] || 0) + 1;
    const action = actionLookup[d.action_id];
    if (action) {
      const est = estimateDecisionCost(action, d.params, session.state);
      totalQueuedCash += est.cashCost;
      totalQueuedEnergy += est.energyCost;
    }
  }

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-lg font-bold text-zinc-100">
              {currentPhase?.name}
              <span className="text-zinc-500 font-normal text-sm ml-2">Phase {phaseIndex + 1}/{totalPhases}</span>
            </h1>
          </div>
          <Badge
            variant="outline"
            className={
              session.current_phase === 'discovery' ? 'bg-purple-900/50 text-purple-300 border-purple-800' :
              session.current_phase === 'mvp' ? 'bg-blue-900/50 text-blue-300 border-blue-800' :
              session.current_phase === 'pivot' ? 'bg-amber-900/50 text-amber-300 border-amber-800' :
              'bg-green-900/50 text-green-300 border-green-800'
            }
          >
            Weeks {currentPhase?.week_start}–{currentPhase?.week_end}
          </Badge>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-lg font-semibold text-zinc-100">
              {formatCurrency(session.state.cash)}
            </div>
            <p className="text-xs text-zinc-500">Cash remaining</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-400"
            onClick={() => router.push(`/student/game/${session.id}/history`)}
          >
            History
          </Button>
        </div>
      </div>

      {/* Phase progress */}
      <Progress value={phaseProgress} className="h-1.5" />

      {/* Narrative polling indicator */}
      {pollingTurnId && (
        <Card className="border-blue-900/50 bg-blue-950/20">
          <CardContent className="py-4 flex items-center gap-3">
            <div className="h-4 w-4 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
            <p className="text-sm text-blue-300">Generating phase report... This will appear automatically.</p>
          </CardContent>
        </Card>
      )}

      {isGameOver ? (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="py-12 text-center space-y-4">
            <h2 className="text-2xl font-bold text-zinc-100">
              {session.status === 'quit' ? 'You Shut Down' : 'Simulation Complete'}
            </h2>
            <p className="text-zinc-400">
              Final cash: {formatCurrency(session.state.cash)} |
              Total revenue: {formatCurrency(session.state.total_revenue)}
            </p>
            <Button onClick={() => router.push(`/student/game/${session.id}/results`)}>
              View Results
            </Button>
          </CardContent>
        </Card>
      ) : isOutOfMoney ? (
        <Card className="border-red-900/50 bg-red-950/20">
          <CardContent className="py-8 text-center space-y-3">
            <h2 className="text-xl font-bold text-red-300">Out of Cash</h2>
            <p className="text-zinc-400">Your startup has run out of money.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Main content area */}
          <div className="lg:col-span-2 space-y-4">
            {/* Top-level tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="bg-zinc-800 border-zinc-700">
                <TabsTrigger value="decisions" className="data-[state=active]:bg-zinc-700">
                  Decisions
                  {store.pendingDecisions.length > 0 && (
                    <Badge className="ml-1.5 bg-blue-600 text-white text-xs h-5 px-1.5">
                      {store.pendingDecisions.length}
                    </Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="research" className="data-[state=active]:bg-zinc-700">
                  Research
                </TabsTrigger>
                <TabsTrigger value="narrative" className="data-[state=active]:bg-zinc-700">
                  Phase Report
                </TabsTrigger>
                <TabsTrigger value="journal" className="data-[state=active]:bg-zinc-700">
                  Journal
                </TabsTrigger>
              </TabsList>

              {/* ── DECISIONS TAB ── */}
              <TabsContent value="decisions" className="space-y-4">
                {/* Phase Briefing */}
                <PhaseBriefing
                  phase={currentPhase}
                  phaseIndex={phaseIndex}
                  totalPhases={totalPhases}
                  state={session.state}
                  previousPhaseName={previousPhase?.name}
                />

                {/* Ethical dilemma */}
                {currentPhase?.ethical_dilemma && (
                  <EthicalDilemma
                    dilemma={currentPhase.ethical_dilemma}
                    alreadyResolved={session.state.ethical_decisions?.some(
                      (d) => d.dilemma_id === currentPhase.ethical_dilemma!.id
                    ) || false}
                    pastDecision={session.state.ethical_decisions?.find(
                      (d) => d.dilemma_id === currentPhase.ethical_dilemma!.id
                    )}
                  />
                )}

                {/* Category tabs (Capsim-style) */}
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {currentPhase?.decision_categories.map((cat) => {
                      const isActive = cat.id === effectiveCategory;
                      const queuedCount = queuedByCategory[cat.id] || 0;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => setActiveCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                            isActive
                              ? 'bg-zinc-700 text-zinc-100 border border-zinc-600'
                              : 'bg-zinc-800/50 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300 border border-transparent'
                          }`}
                        >
                          {cat.name}
                          {queuedCount > 0 && (
                            <span className="ml-1.5 text-blue-400">({queuedCount})</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active category content */}
                  {currentPhase?.decision_categories
                    .filter(cat => cat.id === effectiveCategory)
                    .map((category) => (
                      <Card key={category.id} className="border-zinc-800 bg-zinc-900">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base text-zinc-200">{category.name}</CardTitle>
                          {category.description && (
                            <p className="text-sm text-zinc-400">{category.description}</p>
                          )}
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {category.actions.map((action) => (
                            <DecisionForm
                              key={action.id}
                              action={action}
                              category={category}
                              segments={scenarioConfig.segments}
                              state={session.state}
                            />
                          ))}
                        </CardContent>
                      </Card>
                    ))}
                </div>

                {/* Queued Decisions Summary */}
                {store.pendingDecisions.length > 0 && (
                  <>
                    <Separator className="bg-zinc-800" />
                    <Card className="border-zinc-700 bg-zinc-900">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm text-zinc-300">
                          Queued Decisions ({store.pendingDecisions.length})
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {/* Projected impact summary */}
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-zinc-800/60 rounded p-2">
                            <p className="text-xs text-zinc-500">Est. Cash Spend</p>
                            <p className="text-sm font-medium text-red-400">
                              -{formatCurrency(totalQueuedCash)}
                            </p>
                          </div>
                          <div className="bg-zinc-800/60 rounded p-2">
                            <p className="text-xs text-zinc-500">Projected Cash</p>
                            <p className={`text-sm font-medium ${
                              session.state.cash - totalQueuedCash < 10000 ? 'text-red-400' : 'text-zinc-200'
                            }`}>
                              {formatCurrency(Math.max(0, session.state.cash - totalQueuedCash))}
                            </p>
                          </div>
                          <div className="bg-zinc-800/60 rounded p-2">
                            <p className="text-xs text-zinc-500">Energy</p>
                            <div className="flex items-center gap-1.5">
                              <div className="flex-1 bg-zinc-700 rounded-full h-1.5">
                                <div
                                  className="bg-amber-500 h-1.5 rounded-full transition-all"
                                  style={{ width: `${Math.max(0, Math.min(100, session.state.founder_energy - totalQueuedEnergy))}%` }}
                                />
                              </div>
                              <span className="text-xs text-zinc-400">
                                {Math.max(0, Math.round(session.state.founder_energy - totalQueuedEnergy))}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Decision list */}
                        <div className="space-y-1">
                          {store.pendingDecisions.map((d, i) => (
                            <div key={i} className="flex items-center justify-between p-2 rounded bg-zinc-800/50">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-zinc-500 w-4">{i + 1}.</span>
                                <span className="text-sm text-zinc-300">
                                  {d.action_id.replace(/_/g, ' ')}
                                </span>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-red-400 hover:text-red-300 h-6 px-2 text-xs"
                                onClick={() => store.removeDecision(i)}
                              >
                                Remove
                              </Button>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}

                <Button
                  size="lg"
                  className="w-full"
                  onClick={handleSubmitTurn}
                  disabled={store.isSubmitting || store.pendingDecisions.length === 0 || !!pollingTurnId}
                >
                  {store.isSubmitting
                    ? 'Simulating phase...'
                    : pollingTurnId
                    ? 'Generating report...'
                    : `Complete ${currentPhase?.name} Phase`
                  }
                </Button>
              </TabsContent>

              {/* ── RESEARCH TAB ── */}
              <TabsContent value="research">
                <MarketResearch
                  config={scenarioConfig}
                  state={session.state}
                  currentPhase={session.current_phase}
                  sessionId={session.id}
                  onStateChange={() => router.refresh()}
                />
              </TabsContent>

              {/* ── NARRATIVE TAB ── */}
              <TabsContent value="narrative">
                <NarrativeFeed
                  narrative={latestTurn?.narrative || null}
                  processingStatus={latestTurn?.processing_status || null}
                  week={latestTurn?.week || 0}
                  phaseName={previousPhase?.name || currentPhase?.name || ''}
                  stateBefore={latestTurn?.state_before}
                  stateAfter={latestTurn?.state_after}
                />
              </TabsContent>

              {/* ── JOURNAL TAB ── */}
              <TabsContent value="journal">
                <Card className="border-zinc-800 bg-zinc-900">
                  <CardHeader>
                    <CardTitle className="text-base text-zinc-200">Decision Journal</CardTitle>
                    <p className="text-sm text-zinc-500">
                      Write your rationale for this phase&apos;s decisions. This log is valuable for reflection and assessment.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      value={store.journalEntry}
                      onChange={(e) => store.setJournalEntry(e.target.value)}
                      placeholder="Why are you making these choices? What signals are you responding to? What are you uncertain about?"
                      rows={8}
                      className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                    />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>

          {/* Right: State Dashboard */}
          <div>
            <StateDashboard
              state={session.state}
              config={scenarioConfig}
              phase={session.current_phase}
              week={session.current_week}
            />
          </div>
        </div>
      )}
    </div>
  );
}
