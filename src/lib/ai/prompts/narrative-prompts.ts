// Prompt builders for AI narrative generation

import type { NarrativeContext } from '../index';
import type { LLMMessage } from '../openrouter';
import type { SegmentConfig } from '@/types/scenario';

interface PromptBundle {
  messages: LLMMessage[];
}

function systemMessage(ctx: NarrativeContext): string {
  return `${ctx.config.ai_prompts.system_context}

Current simulation state:
- Week: ${ctx.week} of ${ctx.config.settings.total_weeks}
- Phase: ${ctx.phase}
- Cash remaining: $${ctx.stateAfter.cash.toLocaleString()}
- Brand awareness: ${ctx.stateAfter.brand_awareness}/100
- Noise level: ${ctx.config.settings.noise_level}
${ctx.config.ai_prompts.noise_instructions[ctx.config.settings.noise_level]}

IMPORTANT: Return valid JSON only. No markdown, no code fences.`;
}

export function buildInterviewPrompt(ctx: NarrativeContext, segment: SegmentConfig): PromptBundle {
  const interviewCount = Math.min(
    (ctx.decisions.find(d => d.action_id === 'interview_segment')?.params?.count as number) || 3,
    5
  );

  return {
    messages: [
      {
        role: 'system',
        content: `You generate simulated customer interview responses for a fashion entrepreneurship simulation.

${ctx.config.ai_prompts.interview_style}

Signal clarity: ${ctx.stateAfter.signal_clarity.toFixed(2)} (0=no insight, 1=perfect)
At this clarity level, approximately ${Math.round(ctx.stateAfter.signal_clarity * 100)}% of responses should contain genuine useful signal. The rest should be noise, politeness, or misleading enthusiasm.

Return JSON: { "interviews": [{ "name": "FirstName L.", "response": "..." }] }`,
      },
      {
        role: 'user',
        content: `Generate ${interviewCount} customer interview snippets from the "${segment.name}" segment.

Segment profile: ${segment.description}
Price sensitivity: ${segment.price_sensitivity}
Trend sensitivity: ${segment.trend_sensitivity}

Student's current positioning:
- Aesthetic: ${ctx.stateAfter.aesthetic_direction || 'not yet decided'}
- Price tier: ${ctx.stateAfter.price_tier || 'not yet decided'}
- Brand angle: ${ctx.stateAfter.brand_angle || 'not yet decided'}

Each response should be 2-4 sentences. Make them feel like real people — some ramble, some are curt, some go off-topic. Mix genuine insights with noise.`,
      },
    ],
  };
}

export function buildAdvisorPrompt(ctx: NarrativeContext): PromptBundle {
  const advisors = Object.entries(ctx.config.ai_prompts.advisor_personalities);
  const activeAdvisors = advisors.filter(([id]) =>
    ctx.stateAfter.network_connections.some(c => c.includes(id.split('_')[0]))
  );

  // Default to at least one advisor
  const advisorsToUse = activeAdvisors.length > 0 ? activeAdvisors : [advisors[0]];

  return {
    messages: [
      { role: 'system', content: systemMessage(ctx) },
      {
        role: 'user',
        content: `Generate advisor messages for week ${ctx.week}.

Active advisors: ${advisorsToUse.map(([id, personality]) => `${id}: ${personality}`).join('\n')}

Recent decisions: ${ctx.decisions.map(d => d.action_id).join(', ')}
${ctx.firedEvents.length > 0 ? `Events this week: ${ctx.firedEvents.map(e => e.event_id).join(', ')}` : ''}

Generate 1-2 advisor messages. Each advisor should react to what happened this week based on their personality. Sometimes they're helpful, sometimes wrong, sometimes they contradict each other.

Return JSON: { "messages": [{ "advisor": "advisor_name", "message": "...", "tone": "supportive|cautionary|excited|skeptical" }] }`,
      },
    ],
  };
}

export function buildMarketNewsPrompt(ctx: NarrativeContext): PromptBundle {
  const competitorInfo = Object.values(ctx.stateAfter.competitor_states)
    .filter(c => c.is_alive)
    .map(c => `${c.name}: ${c.visible_actions[c.visible_actions.length - 1] || 'operating normally'}`)
    .join('\n');

  return {
    messages: [
      { role: 'system', content: systemMessage(ctx) },
      {
        role: 'user',
        content: `Generate 1-2 market news items for the fast fashion industry this week.

Competitors:
${competitorInfo}

${ctx.firedEvents.length > 0 ? `Events happening: ${ctx.firedEvents.map(e => e.event_id).join(', ')}` : 'Normal week — generate general industry news.'}

News should feel like real trade press. Some is relevant, some is noise. Mix of competitor moves, industry trends, and macro factors.

Return JSON: { "news": [{ "headline": "...", "body": "1-2 sentences", "type": "competitor|trend|macro|industry" }] }`,
      },
    ],
  };
}

export function buildSocialMediaPrompt(ctx: NarrativeContext): PromptBundle {
  return {
    messages: [
      { role: 'system', content: systemMessage(ctx) },
      {
        role: 'user',
        content: `Generate 1-3 social media mentions/posts about the student's brand this week.

Brand details:
- Name: ${ctx.stateAfter.brand_name || 'the brand'}
- Followers: ${ctx.stateAfter.social_followers}
- Brand reputation: ${ctx.stateAfter.brand_reputation}/100
- Products: ${ctx.stateAfter.product_lines.map(p => p.name).join(', ') || 'none yet'}

Posts should be a mix of customer reactions, organic mentions, and general chatter. At ${ctx.stateAfter.brand_awareness} awareness, keep scale realistic.

Return JSON: { "posts": [{ "platform": "tiktok|instagram|twitter|reddit", "content": "@handle or description + what they said", "sentiment": "positive|negative|neutral", "engagement": number }] }`,
      },
    ],
  };
}

export function buildSummaryPrompt(ctx: NarrativeContext): PromptBundle {
  const cashChange = ctx.stateAfter.cash - ctx.stateBefore.cash;
  const recentRevenue = ctx.stateAfter.revenue_history.slice(-1)[0] || 0;

  return {
    messages: [
      { role: 'system', content: 'You write concise weekly summaries for a business simulation. Write in second person ("You"). Be direct and informative. Return JSON only.' },
      {
        role: 'user',
        content: `Summarize week ${ctx.week} (${ctx.phase} phase) in 2-3 sentences.

Key facts:
- Cash: $${ctx.stateAfter.cash.toLocaleString()} (${cashChange >= 0 ? '+' : ''}$${cashChange.toLocaleString()})
- Revenue this week: $${recentRevenue.toLocaleString()}
- Decisions made: ${ctx.decisions.map(d => d.action_id).join(', ')}
- Events: ${ctx.firedEvents.map(e => e.event_id).join(', ') || 'none'}
- Founder energy: ${ctx.stateAfter.founder_energy}/100

Return JSON: { "summary": "..." }`,
      },
    ],
  };
}
