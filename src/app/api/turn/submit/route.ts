import { NextResponse } from 'next/server';
import { after } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { processPhase, getCurrentPhase } from '@/lib/engine';
import { generateNarrative } from '@/lib/ai';
import type { TurnDecision, GameState } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // Verify user is authenticated
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { session_id, decisions, journal_entry } = body as {
      session_id: string;
      decisions: TurnDecision[];
      journal_entry: string;
    };

    if (!session_id || !decisions || !Array.isArray(decisions)) {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    // Fetch game session
    const { data: session, error: sessionError } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('id', session_id)
      .single();

    if (sessionError || !session) {
      return NextResponse.json({ error: 'Game session not found' }, { status: 404 });
    }

    if (session.status !== 'active') {
      return NextResponse.json({ error: 'Game is not active' }, { status: 400 });
    }

    // Fetch scenario config
    const { data: course } = await supabase
      .from('courses')
      .select('scenarios(config)')
      .eq('id', session.course_id)
      .single();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const scenarioData = (course?.scenarios as any);
    const config = (Array.isArray(scenarioData) ? scenarioData[0]?.config : scenarioData?.config) as ScenarioConfig;
    if (!config) {
      return NextResponse.json({ error: 'Scenario config not found' }, { status: 404 });
    }

    // Validate current phase exists
    const phase = getCurrentPhase(config, session.current_week);
    if (!phase) {
      return NextResponse.json({ error: 'No active phase for this week' }, { status: 400 });
    }

    // Process the full phase through the game engine (no decision count limit — diminishing returns apply)
    const stateBefore = session.state as GameState;
    const { newState, events, phaseTransition } = processPhase(
      stateBefore,
      decisions,
      config,
      phase.id,
      session.random_seed
    );

    // Check if game should end
    const isLastPhase = !phaseTransition;
    const isQuit = decisions.some(d => d.action_id === 'strategic_call' && (d.params?.direction as { id: string })?.id === 'quit');
    const newStatus = isLastPhase ? 'completed' : isQuit ? 'quit' : 'active';

    // Create the turn record
    const { data: turn, error: turnError } = await supabase
      .from('turns')
      .insert({
        session_id,
        week: session.current_week,
        phase: session.current_phase,
        decisions,
        journal_entry: journal_entry || '',
        state_before: stateBefore,
        state_after: newState,
        events_fired: events,
        processing_status: 'pending',
      })
      .select()
      .single();

    if (turnError) {
      return NextResponse.json({ error: 'Failed to create turn record' }, { status: 500 });
    }

    // Advance to next phase's start week, or end of game
    const nextPhase = phaseTransition
      ? config.phases.find((p: { id: string }) => p.id === phaseTransition)
      : null;
    const nextWeek = nextPhase ? nextPhase.week_start : phase.week_end + 1;

    // Update game session
    const { error: updateError } = await supabase
      .from('game_sessions')
      .update({
        state: newState,
        current_week: nextWeek,
        current_phase: phaseTransition || session.current_phase,
        status: newStatus,
      })
      .eq('id', session_id);

    if (updateError) {
      return NextResponse.json({ error: 'Failed to update game session' }, { status: 500 });
    }

    // Generate narrative after response is sent (Next.js keeps the function alive)
    after(async () => {
      await generateNarrativeAsync(turn.id, {
        week: session.current_week,
        phase: session.current_phase,
        decisions,
        stateBefore,
        stateAfter: newState,
        firedEvents: events,
        config,
      });
    });

    return NextResponse.json({
      success: true,
      turn_id: turn.id,
      new_phase: phaseTransition,
      phase_transition: phaseTransition,
      status: newStatus,
    });
  } catch (err) {
    console.error('Turn submission error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function generateNarrativeAsync(
  turnId: string,
  ctx: Parameters<typeof generateNarrative>[0]
) {
  // Create a fresh supabase client for the background task
  const supabase = await createClient();
  try {
    await supabase
      .from('turns')
      .update({ processing_status: 'processing' })
      .eq('id', turnId);

    const narrative = await generateNarrative(ctx);

    await supabase
      .from('turns')
      .update({ narrative, processing_status: 'complete' })
      .eq('id', turnId);
  } catch (err) {
    console.error('Narrative generation failed:', err);
    await supabase
      .from('turns')
      .update({ processing_status: 'error' })
      .eq('id', turnId);
  }
}
