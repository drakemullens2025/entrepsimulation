import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ClassDashboard } from '@/components/instructor/class-dashboard';
import { calculateFinalScore } from '@/lib/engine/scoring';
import type { GameState } from '@/types/game';
import type { ScenarioConfig } from '@/types/scenario';

export default async function ClassDashboardPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: course } = await supabase
    .from('courses')
    .select('*, scenarios(config)')
    .eq('id', courseId)
    .single();

  if (!course) redirect('/instructor');

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scenarioData = course.scenarios as any;
  const config = (Array.isArray(scenarioData) ? scenarioData[0]?.config : scenarioData?.config) as ScenarioConfig;

  // Get all teams with game sessions
  const { data: teams } = await supabase
    .from('teams')
    .select(`
      id, name,
      team_members(user_id, profiles(display_name)),
      game_sessions(id, current_week, current_phase, status, state)
    `)
    .eq('course_id', courseId);

  // Calculate scores for completed/active games
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const teamData = (teams || []).map((team: any) => {
    const session = Array.isArray(team.game_sessions) ? team.game_sessions[0] : null;
    const members = Array.isArray(team.team_members) ? team.team_members : [];
    const state = session?.state as GameState | null;
    const score = state && config ? calculateFinalScore(state, config) : null;

    return {
      id: team.id,
      name: team.name,
      members: members.map((m: { profiles: { display_name: string }[] | { display_name: string } }) => {
        const p = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
        return p?.display_name || 'Unknown';
      }),
      session: session ? {
        id: session.id,
        week: session.current_week,
        phase: session.current_phase,
        status: session.status,
        cash: state?.cash || 0,
        revenue: state?.total_revenue || 0,
        burnRate: state?.metrics?.burn_rate || 0,
        ltv_cac: state?.metrics?.ltv_cac_ratio || 0,
        ethicalDecisions: state?.ethical_decisions?.length || 0,
      } : null,
      score,
    };
  });

  return (
    <ClassDashboard
      courseTitle={course.title}
      courseId={courseId}
      teams={teamData}
    />
  );
}
