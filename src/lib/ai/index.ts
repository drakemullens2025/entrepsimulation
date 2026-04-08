// AI narrative generation orchestrator
// Runs after the game engine processes a turn. Non-blocking, async.

import type { GameState, TurnDecision, NarrativeContent } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';
import { callLLMJson } from './openrouter';
import { buildInterviewPrompt, buildAdvisorPrompt, buildMarketNewsPrompt, buildSocialMediaPrompt, buildSummaryPrompt } from './prompts/narrative-prompts';

export interface NarrativeContext {
  week: number;
  phase: string;
  decisions: TurnDecision[];
  stateBefore: GameState;
  stateAfter: GameState;
  firedEvents: Array<{ event_id: string; data: Record<string, unknown> }>;
  config: ScenarioConfig;
}

/**
 * Generate all narrative content for a turn.
 * Runs multiple LLM calls in parallel for speed.
 */
export async function generateNarrative(ctx: NarrativeContext): Promise<NarrativeContent> {
  const narrative: NarrativeContent = {
    customer_interviews: [],
    advisor_messages: [],
    market_news: [],
    social_media: [],
    competitor_updates: [],
    events: [],
    dashboard_summary: '',
  };

  // Determine what narrative types are needed based on decisions and phase
  const promises: Array<Promise<void>> = [];

  // Customer interviews (if interview action was taken)
  const interviewDecisions = ctx.decisions.filter(d => d.action_id === 'interview_segment');
  if (interviewDecisions.length > 0) {
    promises.push(
      generateInterviews(ctx, interviewDecisions).then(interviews => {
        narrative.customer_interviews = interviews;
      }).catch(() => { /* graceful degradation */ })
    );
  }

  // Advisor messages (periodic + event-triggered)
  if (ctx.week % 3 === 0 || ctx.firedEvents.length > 0) {
    promises.push(
      generateAdvisorMessages(ctx).then(messages => {
        narrative.advisor_messages = messages;
      }).catch(() => {})
    );
  }

  // Market news (every turn has some)
  promises.push(
    generateMarketNews(ctx).then(news => {
      narrative.market_news = news;
    }).catch(() => {})
  );

  // Social media (if brand has any presence)
  if (ctx.stateAfter.social_followers > 0 || ctx.stateAfter.brand_awareness > 5) {
    promises.push(
      generateSocialMedia(ctx).then(social => {
        narrative.social_media = social;
      }).catch(() => {})
    );
  }

  // Dashboard summary (always)
  promises.push(
    generateDashboardSummary(ctx).then(summary => {
      narrative.dashboard_summary = summary;
    }).catch(() => {
      narrative.dashboard_summary = `Week ${ctx.week} complete.`;
    })
  );

  // Add event narratives
  for (const event of ctx.firedEvents) {
    const eventConfig = ctx.config.events.find(e => e.id === event.event_id);
    if (eventConfig) {
      narrative.events.push({
        event_id: event.event_id,
        title: eventConfig.name,
        description: eventConfig.narrative_prompt_context,
        choices: eventConfig.choices?.map(c => ({ id: c.id, label: c.label })),
      });
    }
  }

  // Add competitor updates from state
  for (const [compId, compState] of Object.entries(ctx.stateAfter.competitor_states)) {
    const lastAction = compState.visible_actions[compState.visible_actions.length - 1];
    if (lastAction && compState.is_alive) {
      narrative.competitor_updates.push({
        competitor: compState.name,
        action: lastAction,
        detail: '',
      });
    }
  }

  await Promise.all(promises);
  return narrative;
}

async function generateInterviews(
  ctx: NarrativeContext,
  interviewDecisions: TurnDecision[]
): Promise<NarrativeContent['customer_interviews']> {
  const segment = ctx.config.segments.find(s => s.id === interviewDecisions[0]?.params?.segment);
  if (!segment) return [];

  const prompt = buildInterviewPrompt(ctx, segment);
  const result = await callLLMJson<{ interviews: Array<{ name: string; response: string }> }>(prompt.messages, { temperature: 0.9 });

  return result.interviews.map(i => ({
    segment: segment.id,
    transcript: `**${i.name}:** "${i.response}"`,
    quality: ctx.stateAfter.signal_clarity > 0.5 ? 'high' : 'mixed',
  }));
}

async function generateAdvisorMessages(
  ctx: NarrativeContext
): Promise<NarrativeContent['advisor_messages']> {
  const prompt = buildAdvisorPrompt(ctx);
  const result = await callLLMJson<{ messages: Array<{ advisor: string; message: string; tone: string }> }>(prompt.messages);
  return result.messages;
}

async function generateMarketNews(
  ctx: NarrativeContext
): Promise<NarrativeContent['market_news']> {
  const prompt = buildMarketNewsPrompt(ctx);
  const result = await callLLMJson<{ news: Array<{ headline: string; body: string; type: string }> }>(prompt.messages);
  return result.news;
}

async function generateSocialMedia(
  ctx: NarrativeContext
): Promise<NarrativeContent['social_media']> {
  const prompt = buildSocialMediaPrompt(ctx);
  const result = await callLLMJson<{ posts: Array<{ platform: string; content: string; sentiment: string; engagement: number }> }>(prompt.messages);
  return result.posts;
}

async function generateDashboardSummary(ctx: NarrativeContext): Promise<string> {
  const prompt = buildSummaryPrompt(ctx);
  const result = await callLLMJson<{ summary: string }>(prompt.messages);
  return result.summary;
}
