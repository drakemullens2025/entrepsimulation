import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default async function CourseDetailPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: course } = await supabase
    .from('courses')
    .select('*, scenarios(name, description, config)')
    .eq('id', courseId)
    .single();

  if (!course) redirect('/instructor');

  // Get teams and their game sessions
  const { data: teams } = await supabase
    .from('teams')
    .select(`
      id,
      name,
      team_members(user_id, role, profiles(display_name)),
      game_sessions(id, current_week, current_phase, status, state)
    `)
    .eq('course_id', courseId);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">{course.title}</h1>
        <p className="text-zinc-400 mt-1">{course.description || course.scenarios?.name}</p>
        <div className="flex items-center gap-3 mt-3">
          <span className="text-sm text-zinc-500">
            Invite Code: <span className="font-mono text-zinc-300 bg-zinc-800 px-2 py-0.5 rounded">{course.invite_code}</span>
          </span>
          <Badge
            variant="outline"
            className={course.is_active
              ? 'bg-green-900/50 text-green-300 border-green-800'
              : 'bg-zinc-800 text-zinc-500'
            }
          >
            {course.is_active ? 'Active' : 'Inactive'}
          </Badge>
        </div>
        <div className="flex gap-2 mt-4">
          <Link href={`/instructor/courses/${courseId}/dashboard`}>
            <Button>Class Dashboard</Button>
          </Link>
        </div>
      </div>

      {/* Teams overview */}
      <div>
        <h2 className="text-lg font-semibold text-zinc-200 mb-4">
          Teams ({teams?.length || 0})
        </h2>
        {!teams || teams.length === 0 ? (
          <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
            <CardContent className="py-8 text-center">
              <p className="text-zinc-500">No teams have joined yet. Share the invite code with students.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => {
              const session = team.game_sessions?.[0];
              const members = team.team_members || [];

              return (
                <Card key={team.id} className="border-zinc-800 bg-zinc-900">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base text-zinc-200">{team.name}</CardTitle>
                    <CardDescription className="text-zinc-500">
                      {members.length} member{members.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Members */}
                    <div className="space-y-1">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {members.map((m: any) => (
                        <p key={m.user_id} className="text-xs text-zinc-400">
                          {(Array.isArray(m.profiles) ? m.profiles[0]?.display_name : m.profiles?.display_name) || 'Unknown'}
                        </p>
                      ))}
                    </div>

                    {/* Game status */}
                    {session ? (
                      <div className="space-y-2 pt-2 border-t border-zinc-800">
                        <div className="flex justify-between text-sm">
                          <span className="text-zinc-400">Week {session.current_week}</span>
                          <Badge
                            variant="outline"
                            className={
                              session.current_phase === 'discovery' ? 'bg-purple-900/30 text-purple-300 border-purple-800 text-xs' :
                              session.current_phase === 'mvp' ? 'bg-blue-900/30 text-blue-300 border-blue-800 text-xs' :
                              session.current_phase === 'pivot' ? 'bg-amber-900/30 text-amber-300 border-amber-800 text-xs' :
                              'bg-green-900/30 text-green-300 border-green-800 text-xs'
                            }
                          >
                            {session.current_phase}
                          </Badge>
                        </div>
                        <div className="flex justify-between text-xs text-zinc-500">
                          <span>Cash: ${((session.state as { cash?: number })?.cash || 0).toLocaleString()}</span>
                          <span className="capitalize">{session.status}</span>
                        </div>
                        <div className="w-full bg-zinc-800 rounded-full h-1.5">
                          <div
                            className="bg-blue-500 h-1.5 rounded-full"
                            style={{ width: `${(session.current_week / 78) * 100}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-zinc-600 pt-2 border-t border-zinc-800">
                        Not started yet
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
