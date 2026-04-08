import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ResultsView } from '@/components/game/results-view';
import { calculateFinalScore } from '@/lib/engine/scoring';
import type { GameState } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';

export default async function ResultsPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: session } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (!session) redirect('/student');

  const { data: course } = await supabase
    .from('courses')
    .select('scenarios(config)')
    .eq('id', session.course_id)
    .single();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scenarioData = course?.scenarios as any;
  const config = (Array.isArray(scenarioData) ? scenarioData[0]?.config : scenarioData?.config) as ScenarioConfig;

  const { data: turns } = await supabase
    .from('turns')
    .select('week, phase, decisions, journal_entry, events_fired')
    .eq('session_id', sessionId)
    .order('week', { ascending: true });

  const state = session.state as GameState;
  const score = config ? calculateFinalScore(state, config) : null;

  return (
    <ResultsView
      session={session}
      state={state}
      score={score}
      turns={turns || []}
      config={config}
    />
  );
}
