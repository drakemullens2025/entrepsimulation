import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { GameView } from '@/components/game/game-view';

export default async function GamePage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: session, error } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  if (error || !session) {
    redirect('/student');
  }

  // Get the course and scenario config
  const { data: course } = await supabase
    .from('courses')
    .select('*, scenarios(config)')
    .eq('id', session.course_id)
    .single();

  // Get the latest turn for narrative display
  const { data: latestTurn } = await supabase
    .from('turns')
    .select('*')
    .eq('session_id', sessionId)
    .order('week', { ascending: false })
    .limit(1)
    .single();

  const scenarioConfig = course?.scenarios?.config || null;

  // Extract array from scenarios if needed
  const scenarios = course?.scenarios;
  const resolvedConfig = Array.isArray(scenarios) ? scenarios[0]?.config : scenarios?.config;

  return (
    <GameView
      session={session}
      scenarioConfig={resolvedConfig || scenarioConfig}
      latestTurn={latestTurn}
      userId={user.id}
    />
  );
}
