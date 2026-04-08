'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/engine/utils';
import type { NarrativeContent, GameState } from '@/types/game';

interface NarrativeFeedProps {
  narrative: NarrativeContent | null;
  processingStatus: string | null;
  week: number;
  phaseName?: string;
  stateBefore?: GameState;
  stateAfter?: GameState;
}

/** Safely coerce a narrative field to an array (AI may return non-arrays) */
function safeArray<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  return [];
}

export function NarrativeFeed({ narrative, processingStatus, week, phaseName, stateBefore, stateAfter }: NarrativeFeedProps) {
  if (!narrative && !processingStatus) {
    return (
      <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
        <CardContent className="py-12 text-center">
          <p className="text-zinc-500">Complete your first phase to receive a performance report.</p>
        </CardContent>
      </Card>
    );
  }

  if (processingStatus === 'pending' || processingStatus === 'processing') {
    return (
      <Card className="border-zinc-800 bg-zinc-900">
        <CardContent className="py-8 text-center space-y-2">
          <div className="animate-pulse text-zinc-400">Generating phase report...</div>
          <p className="text-xs text-zinc-600">AI is analyzing your decisions and simulating the phase outcomes.</p>
        </CardContent>
      </Card>
    );
  }

  if (!narrative) {
    return (
      <Card className="border-zinc-800 bg-zinc-900/50">
        <CardContent className="py-8 text-center">
          <p className="text-zinc-500">No narrative available for this turn.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Phase Outcomes — before/after deltas */}
      {stateBefore && stateAfter && (
        <Card className="border-zinc-700 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
              Phase Outcomes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <DeltaMetric
                label="Cash"
                before={stateBefore.cash}
                after={stateAfter.cash}
                format="currency"
              />
              <DeltaMetric
                label="Revenue"
                before={stateBefore.total_revenue}
                after={stateAfter.total_revenue}
                format="currency"
              />
              <DeltaMetric
                label="Interviews"
                before={Object.values(stateBefore.interviews_completed).reduce((a, b) => a + b, 0)}
                after={Object.values(stateAfter.interviews_completed).reduce((a, b) => a + b, 0)}
                format="number"
              />
              <DeltaMetric
                label="Social Followers"
                before={stateBefore.social_followers}
                after={stateAfter.social_followers}
                format="number"
              />
              <DeltaMetric
                label="Brand Awareness"
                before={Math.round(stateBefore.brand_awareness)}
                after={Math.round(stateAfter.brand_awareness)}
                format="number"
              />
              <DeltaMetric
                label="Products"
                before={stateBefore.product_lines.length}
                after={stateAfter.product_lines.length}
                format="number"
              />
              {stateAfter.total_revenue > 0 && (
                <DeltaMetric
                  label="MRR"
                  before={stateBefore.metrics.mrr}
                  after={stateAfter.metrics.mrr}
                  format="currency"
                />
              )}
              {stateAfter.hired_members.length > 0 && (
                <DeltaMetric
                  label="Team Size"
                  before={stateBefore.hired_members.length}
                  after={stateAfter.hired_members.length}
                  format="number"
                />
              )}
              <DeltaMetric
                label="Email List"
                before={stateBefore.email_list_size}
                after={stateAfter.email_list_size}
                format="number"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Phase Summary */}
      {narrative.dashboard_summary && (
        <Card className="border-blue-900/50 bg-blue-950/20">
          <CardContent className="py-4">
            <p className="text-sm text-zinc-300">{narrative.dashboard_summary}</p>
            <p className="text-xs text-zinc-600 mt-2">{phaseName ? `${phaseName} Phase` : `Week ${week}`} Results</p>
          </CardContent>
        </Card>
      )}

      {/* Customer Interviews */}
      {safeArray(narrative.customer_interviews).length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider flex items-center gap-2">
              Customer Interviews
              <Badge variant="outline" className="text-xs bg-purple-900/30 text-purple-300 border-purple-800">
                {safeArray(narrative.customer_interviews).length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {safeArray<{transcript: string; segment: string; quality: string}>(narrative.customer_interviews).map((interview, i) => (
              <div key={i} className="p-3 rounded bg-zinc-800/50 space-y-1">
                <p className="text-sm text-zinc-300">{interview.transcript}</p>
                <p className="text-xs text-zinc-600">
                  Segment: {interview.segment.replace(/_/g, ' ')}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Advisor Messages */}
      {safeArray(narrative.advisor_messages).length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
              Advisor Messages
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {safeArray<{advisor: string; message: string; tone: string}>(narrative.advisor_messages).map((msg, i) => (
              <div key={i} className="p-3 rounded bg-zinc-800/50 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-zinc-400">
                    {msg.advisor.replace(/_/g, ' ')}
                  </span>
                  <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                    {msg.tone}
                  </Badge>
                </div>
                <p className="text-sm text-zinc-300">{msg.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Market News */}
      {safeArray(narrative.market_news).length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
              Market News
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {safeArray<{headline: string; body: string; type: string}>(narrative.market_news).map((news, i) => (
              <div key={i} className="p-3 rounded bg-zinc-800/50 space-y-1">
                <h4 className="text-sm font-medium text-zinc-200">{news.headline}</h4>
                <p className="text-sm text-zinc-400">{news.body}</p>
                <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-600">
                  {news.type}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Social Media */}
      {safeArray(narrative.social_media).length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
              Social Media
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {safeArray<{platform: string; content: string; sentiment: string; engagement: number}>(narrative.social_media).map((post, i) => (
              <div key={i} className="p-3 rounded bg-zinc-800/50 space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                    {post.platform}
                  </Badge>
                  <Badge
                    variant="outline"
                    className={`text-xs ${
                      post.sentiment === 'positive' ? 'border-green-800 text-green-400' :
                      post.sentiment === 'negative' ? 'border-red-800 text-red-400' :
                      'border-zinc-700 text-zinc-500'
                    }`}
                  >
                    {post.sentiment}
                  </Badge>
                </div>
                <p className="text-sm text-zinc-300">{post.content}</p>
                {post.engagement > 0 && (
                  <p className="text-xs text-zinc-600">{post.engagement} engagements</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Events */}
      {safeArray(narrative.events).length > 0 && (
        <Card className="border-amber-900/50 bg-amber-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-amber-400 uppercase tracking-wider">
              Events This Phase
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {safeArray<{event_id: string; title: string; description: string}>(narrative.events).map((event, i) => (
              <div key={i} className="p-3 rounded bg-zinc-800/50 space-y-2">
                <h4 className="text-sm font-medium text-zinc-200">{event.title}</h4>
                <p className="text-sm text-zinc-400">{event.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Competitor Updates */}
      {safeArray(narrative.competitor_updates).length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-zinc-400 uppercase tracking-wider">
              Competitor Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {safeArray<{competitor: string; action: string}>(narrative.competitor_updates).map((update, i) => (
              <div key={i} className="flex items-start gap-2 p-2 rounded bg-zinc-800/50">
                <span className="text-sm font-medium text-zinc-300">{update.competitor}:</span>
                <span className="text-sm text-zinc-400">{update.action}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function DeltaMetric({
  label,
  before,
  after,
  format,
}: {
  label: string;
  before: number;
  after: number;
  format: 'currency' | 'number';
}) {
  const delta = after - before;
  const hasChange = delta !== 0;
  const isPositive = delta > 0;

  const formatValue = (v: number) =>
    format === 'currency' ? formatCurrency(v) : v.toLocaleString();

  return (
    <div className="bg-zinc-800/50 rounded p-2.5">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="text-sm font-medium text-zinc-200">{formatValue(after)}</p>
      {hasChange && (
        <p className={`text-xs ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {isPositive ? '+' : ''}{formatValue(delta)}
        </p>
      )}
    </div>
  );
}
