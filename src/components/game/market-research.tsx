'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { formatCurrency } from '@/lib/engine/utils';
import { useGameStore } from '@/lib/store/game-store';
import { toast } from 'sonner';
import type { ScenarioConfig, ResearchReport } from '@/types/scenario';
import type { GameState } from '@/types/game';

interface MarketResearchProps {
  config: ScenarioConfig;
  state: GameState;
  currentPhase: string;
  sessionId: string;
  onStateChange: () => void;
}

// Static research content that reports reveal
const REPORT_CONTENT: Record<string, React.ReactNode> = {
  segment_details: (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-zinc-200">Segment Analysis</h4>
      <div className="space-y-2 text-xs text-zinc-400">
        <p><strong className="text-zinc-300">College Students</strong> — Largest segment. Extremely price-sensitive (won&apos;t pay &gt;$35). Trend-driven, discover brands via TikTok. High churn but viral potential.</p>
        <p><strong className="text-zinc-300">Young Professionals</strong> — Willing to pay $40-$80 for quality. Value brand story. Instagram-driven. Higher LTV, lower acquisition via paid.</p>
        <p><strong className="text-zinc-300">Plus-Size Market</strong> — Underserved and loyal when served well. Extended sizing is +30% production cost but unlocks a dedicated community with low competition.</p>
        <p><strong className="text-zinc-300">Streetwear Enthusiasts</strong> — Price-insensitive ($80-$200). Brand-obsessed. Limited drops work. Hard to reach without credibility or collaborations.</p>
        <p><strong className="text-zinc-300">Sustainable Buyers</strong> — Small but growing. Will pay premium for verified sustainable practices. Research-heavy before purchase. Extremely loyal.</p>
        <p><strong className="text-zinc-300">Budget Parents</strong> — Price-first. Bulk buyers. Low trend sensitivity. Practical — durability matters more than aesthetics. High volume, thin margins.</p>
      </div>
    </div>
  ),
  competitor_details: (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-zinc-200">Competitor Intelligence</h4>
      <div className="space-y-2 text-xs text-zinc-400">
        <p><strong className="text-zinc-300">Fast Threads</strong> — VC-backed, burning cash for market share. Ultra-low prices ($12-$25), massive ad spend. Weakness: quality complaints, no brand loyalty. Likely to raise again or shut down.</p>
        <p><strong className="text-zinc-300">Verde Collective</strong> — Sustainability-focused, premium ($60-$120). Small but fiercely loyal customer base. Weakness: slow to adapt to trends, limited size range. May struggle to scale.</p>
        <p><strong className="text-zinc-300">Hype Label</strong> — Influencer-driven, limited drops, high prices ($80-$200). Strong brand but thin operations. Weakness: dependent on a few creators, no repeat purchase strategy. One bad collab away from irrelevance.</p>
      </div>
    </div>
  ),
  market_trends: (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-zinc-200">Market Trends 2026</h4>
      <div className="space-y-2 text-xs text-zinc-400">
        <p><strong className="text-zinc-300">TikTok Shop dominance</strong> — Social commerce is now 18% of DTC fashion sales, up from 8% last year. Brands without a TikTok strategy are invisible to Gen Z.</p>
        <p><strong className="text-zinc-300">Sustainability skepticism</strong> — Greenwashing backlash means consumers now demand proof. Certifications and supply chain transparency matter more than marketing claims.</p>
        <p><strong className="text-zinc-300">Size inclusivity</strong> — Brands offering extended sizing see 22% higher customer satisfaction and 15% lower return rates. Still underserved by most competitors.</p>
        <p><strong className="text-zinc-300">Micro-drop model</strong> — Small, frequent drops (weekly or biweekly) outperform seasonal collections for DTC brands. Creates urgency without artificial scarcity.</p>
        <p><strong className="text-zinc-300">Rising CAC</strong> — Meta/Instagram CPMs up 30% YoY. Google Shopping still converts but is expensive. Content and community are the only channels with improving economics.</p>
      </div>
    </div>
  ),
  financial_benchmarks: (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-zinc-200">DTC Fashion Benchmarks</h4>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <BenchmarkRow label="Gross Margin" good="60-70%" avg="45-55%" bad="<40%" />
        <BenchmarkRow label="CAC (Meta)" good="<$25" avg="$25-$50" bad=">$50" />
        <BenchmarkRow label="CAC (TikTok)" good="<$15" avg="$15-$35" bad=">$35" />
        <BenchmarkRow label="LTV:CAC" good=">4x" avg="2-4x" bad="<2x" />
        <BenchmarkRow label="Return Rate" good="<8%" avg="8-15%" bad=">15%" />
        <BenchmarkRow label="Repeat Rate" good=">30%" avg="15-30%" bad="<15%" />
        <BenchmarkRow label="Conv. Rate" good=">3%" avg="1.5-3%" bad="<1.5%" />
        <BenchmarkRow label="MoM Growth" good=">20%" avg="10-20%" bad="<10%" />
      </div>
    </div>
  ),
  consultant_advice: null, // Generated dynamically based on state
};

function BenchmarkRow({ label, good, avg, bad }: { label: string; good: string; avg: string; bad: string }) {
  return (
    <div className="bg-zinc-800/40 rounded p-2 col-span-1">
      <p className="text-zinc-400 mb-1">{label}</p>
      <div className="flex gap-2">
        <span className="text-green-400">{good}</span>
        <span className="text-zinc-500">|</span>
        <span className="text-yellow-400">{avg}</span>
        <span className="text-zinc-500">|</span>
        <span className="text-red-400">{bad}</span>
      </div>
    </div>
  );
}

export function MarketResearch({ config, state, currentPhase, sessionId, onStateChange }: MarketResearchProps) {
  const [purchasing, setPurchasing] = useState<string | null>(null);

  const phaseOrder = ['discovery', 'mvp', 'pivot', 'scale'];
  const currentPhaseIndex = phaseOrder.indexOf(currentPhase);

  async function handlePurchase(report: ResearchReport) {
    if (state.purchased_reports.includes(report.id)) {
      toast.error('You already own this report');
      return;
    }
    if (state.cash < report.cost) {
      toast.error('Not enough cash to purchase this report');
      return;
    }

    setPurchasing(report.id);
    try {
      const supabase = (await import('@/lib/supabase/client')).createClient();

      // Update state: deduct cash and add report
      const newState = {
        ...state,
        cash: state.cash - report.cost,
        purchased_reports: [...state.purchased_reports, report.id],
      };

      const { error } = await supabase
        .from('game_sessions')
        .update({ state: newState })
        .eq('id', sessionId);

      if (error) throw error;

      toast.success(`Purchased: ${report.name}`);
      onStateChange(); // Trigger page refresh to reflect new state
    } catch {
      toast.error('Failed to purchase report');
    } finally {
      setPurchasing(null);
    }
  }

  function isAvailable(report: ResearchReport): boolean {
    const requiredPhaseIndex = phaseOrder.indexOf(report.available_from_phase);
    return currentPhaseIndex >= requiredPhaseIndex;
  }

  return (
    <div className="space-y-4">
      {/* Free market data */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
            Public Market Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Segments overview */}
          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Customer Segments</p>
            <div className="grid grid-cols-2 gap-2">
              {config.segments.map((seg) => (
                <div key={seg.id} className="bg-zinc-800/50 rounded p-2">
                  <p className="text-xs font-medium text-zinc-300">{seg.name}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{seg.description}</p>
                  <div className="flex gap-2 mt-1">
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                      {seg.size}
                    </Badge>
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                      ${seg.price_sensitivity} price
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator className="bg-zinc-800" />

          {/* Competitors overview */}
          <div>
            <p className="text-xs font-medium text-zinc-300 mb-2">Known Competitors</p>
            <div className="space-y-2">
              {config.competitors.map((comp) => (
                <div key={comp.id} className="bg-zinc-800/50 rounded p-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-zinc-300">{comp.name}</p>
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                      {comp.strategy.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">{comp.description}</p>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Purchasable reports */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
            Research Reports
          </CardTitle>
          <p className="text-xs text-zinc-500">Purchase professional research to make better decisions.</p>
        </CardHeader>
        <CardContent className="space-y-3">
          {config.research_reports.map((report) => {
            const owned = state.purchased_reports.includes(report.id);
            const available = isAvailable(report);
            const queued = useGameStore.getState().pendingDecisions.some(
              d => d.action_id === 'purchase_report' && d.params.report_id === report.id
            );

            return (
              <div key={report.id} className={`rounded-lg border p-3 space-y-2 ${
                owned ? 'border-green-900/50 bg-green-950/10' :
                !available ? 'border-zinc-800 bg-zinc-900/50 opacity-50' :
                'border-zinc-700 bg-zinc-800/50'
              }`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-zinc-200">{report.name}</p>
                      {owned && <Badge className="bg-green-900/50 text-green-300 text-xs">Owned</Badge>}
                      {queued && !owned && <Badge className="bg-blue-900/50 text-blue-300 text-xs">Queued</Badge>}
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{report.description}</p>
                  </div>
                  {!owned && !queued && available && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-zinc-600 text-zinc-300 shrink-0 ml-3"
                      onClick={() => handlePurchase(report)}
                      disabled={purchasing === report.id}
                    >
                      {purchasing === report.id ? 'Buying...' : formatCurrency(report.cost)}
                    </Button>
                  )}
                  {!available && (
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500 shrink-0 ml-3">
                      Available in {report.available_from_phase}
                    </Badge>
                  )}
                </div>

                {/* Show report content if owned */}
                {owned && REPORT_CONTENT[report.reveals[0]] && (
                  <>
                    <Separator className="bg-zinc-700/50" />
                    {REPORT_CONTENT[report.reveals[0]]}
                  </>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
