'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/engine/utils';
import type { PhaseConfig } from '@/types/scenario';
import type { GameState } from '@/types/game';

interface PhaseBriefingProps {
  phase: PhaseConfig;
  phaseIndex: number;
  totalPhases: number;
  state: GameState;
  previousPhaseName?: string;
}

export function PhaseBriefing({ phase, phaseIndex, totalPhases, state, previousPhaseName }: PhaseBriefingProps) {
  const { briefing } = phase;

  return (
    <Card className="border-zinc-700 bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-800">
      <CardContent className="py-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="bg-blue-900/30 text-blue-300 border-blue-800 text-xs">
                Phase {phaseIndex + 1} of {totalPhases}
              </Badge>
              <span className="text-xs text-zinc-500">Weeks {phase.week_start}–{phase.week_end}</span>
            </div>
            <h2 className="text-lg font-semibold text-zinc-100">{phase.name}</h2>
            <p className="text-sm text-blue-300/80 font-medium mt-0.5">{briefing.goal}</p>
          </div>
        </div>

        {/* Key question */}
        <div className="bg-zinc-800/60 rounded-lg p-3 border border-zinc-700/50">
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-1">Key Question</p>
          <p className="text-sm text-zinc-200 italic">&ldquo;{briefing.key_question}&rdquo;</p>
        </div>

        {/* Context */}
        <p className="text-sm text-zinc-400 leading-relaxed">{briefing.context}</p>

        {/* Previous phase results (Phase 2+) */}
        {phaseIndex > 0 && previousPhaseName && (
          <>
            <Separator className="bg-zinc-700/50" />
            <div>
              <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">
                Results from {previousPhaseName}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <MiniMetric label="Cash Remaining" value={formatCurrency(state.cash)} />
                <MiniMetric label="Total Revenue" value={formatCurrency(state.total_revenue)} />
                <MiniMetric
                  label="Interviews Done"
                  value={String(Object.values(state.interviews_completed).reduce((a, b) => a + b, 0))}
                />
                <MiniMetric
                  label="Products"
                  value={String(state.product_lines.length)}
                />
              </div>
            </div>
          </>
        )}

        {/* Tips */}
        <div>
          <p className="text-xs text-zinc-500 uppercase tracking-wider mb-2">Tips for this phase</p>
          <ul className="space-y-1">
            {briefing.tips.map((tip, i) => (
              <li key={i} className="text-xs text-zinc-400 flex items-start gap-2">
                <span className="text-blue-400 mt-0.5 shrink-0">-</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-zinc-800/40 rounded px-3 py-2">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="text-sm font-medium text-zinc-200">{value}</p>
    </div>
  );
}
