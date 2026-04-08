'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface StudentDashboardProps {
  memberships: Array<{
    team_id: string;
    role: string;
    teams: {
      id: string;
      name: string;
      course_id: string;
      courses: {
        id: string;
        title: string;
        description: string;
        is_active: boolean;
        scenarios: { name: string } | null;
      } | null;
      game_sessions: Array<{
        id: string;
        current_week: number;
        current_phase: string;
        status: string;
        state: { cash?: number };
      }>;
    } | null;
  }>;
  userId: string;
}

export function StudentDashboard({ memberships, userId }: StudentDashboardProps) {
  const [inviteCode, setInviteCode] = useState('');
  const [joining, setJoining] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleJoinCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setJoining(true);

    try {
      // Find course by invite code
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .select('id, title')
        .eq('invite_code', inviteCode.trim())
        .eq('is_active', true)
        .single();

      if (courseError || !course) {
        toast.error('Invalid invite code or course is not active');
        setJoining(false);
        return;
      }

      // Create a team for this student in the course
      const { data: team, error: teamError } = await supabase
        .from('teams')
        .insert({ course_id: course.id, name: `Team` })
        .select()
        .single();

      if (teamError) throw teamError;

      // Join the team
      const { error: joinError } = await supabase
        .from('team_members')
        .insert({ team_id: team.id, user_id: userId, role: 'lead' });

      if (joinError) throw joinError;

      toast.success(`Joined "${course.title}" successfully!`);
      setInviteCode('');
      router.refresh();
    } catch (err) {
      toast.error('Failed to join course');
      console.error(err);
    } finally {
      setJoining(false);
    }
  }

  const phaseBadgeColor: Record<string, string> = {
    discovery: 'bg-purple-900/50 text-purple-300 border-purple-800',
    mvp: 'bg-blue-900/50 text-blue-300 border-blue-800',
    pivot: 'bg-amber-900/50 text-amber-300 border-amber-800',
    scale: 'bg-green-900/50 text-green-300 border-green-800',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">My Games</h1>
        <p className="text-zinc-400 mt-1">Your active simulations and courses</p>
      </div>

      {/* Join course */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-lg text-zinc-100">Join a Course</CardTitle>
          <CardDescription className="text-zinc-400">Enter an invite code from your instructor</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleJoinCourse} className="flex gap-3">
            <Input
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Enter invite code"
              className="max-w-xs bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
            />
            <Button type="submit" disabled={joining}>
              {joining ? 'Joining...' : 'Join'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Active games */}
      {memberships.length === 0 ? (
        <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
          <CardContent className="py-12 text-center">
            <p className="text-zinc-500">No active games yet. Join a course to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {memberships.map((m) => {
            const team = m.teams;
            if (!team?.courses) return null;
            const course = team.courses;
            const session = team.game_sessions?.[0];

            return (
              <Card key={team.id} className="border-zinc-800 bg-zinc-900 hover:border-zinc-700 transition-colors">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg text-zinc-100">{course.title}</CardTitle>
                      <CardDescription className="text-zinc-400">
                        {course.scenarios?.name || 'Custom scenario'}
                      </CardDescription>
                    </div>
                    {session && (
                      <Badge variant="outline" className={phaseBadgeColor[session.current_phase] || ''}>
                        {session.current_phase}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {session ? (
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-zinc-400 capitalize">{session.current_phase} Phase</span>
                        <span className="text-zinc-400">
                          ${((session.state?.cash || 0)).toLocaleString()} cash
                        </span>
                      </div>
                      <div className="w-full bg-zinc-800 rounded-full h-2">
                        <div
                          className="bg-blue-500 h-2 rounded-full transition-all"
                          style={{ width: `${({'discovery': 25, 'mvp': 50, 'pivot': 75, 'scale': 100}[session.current_phase] || 25)}%` }}
                        />
                      </div>
                      <Button
                        className="w-full"
                        onClick={() => router.push(`/student/game/${session.id}`)}
                      >
                        {session.status === 'active' ? 'Continue Playing' : 'View Results'}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      className="w-full"
                      onClick={() => router.push(`/student/game/new?team=${team.id}&course=${course.id}`)}
                    >
                      Start Simulation
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
