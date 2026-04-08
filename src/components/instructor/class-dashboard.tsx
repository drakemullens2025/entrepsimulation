'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatCurrency } from '@/lib/engine/utils';
import type { ScoreResult } from '@/lib/engine/scoring';

interface TeamData {
  id: string;
  name: string;
  members: string[];
  session: {
    id: string;
    week: number;
    phase: string;
    status: string;
    cash: number;
    revenue: number;
    burnRate: number;
    ltv_cac: number;
    ethicalDecisions: number;
  } | null;
  score: ScoreResult | null;
}

interface ClassDashboardProps {
  courseTitle: string;
  courseId: string;
  teams: TeamData[];
}

export function ClassDashboard({ courseTitle, courseId, teams }: ClassDashboardProps) {
  const activeTeams = teams.filter(t => t.session);
  const avgWeek = activeTeams.length > 0
    ? Math.round(activeTeams.reduce((s, t) => s + (t.session?.week || 0), 0) / activeTeams.length)
    : 0;
  const avgRevenue = activeTeams.length > 0
    ? activeTeams.reduce((s, t) => s + (t.session?.revenue || 0), 0) / activeTeams.length
    : 0;

  // Sort by score or revenue
  const sorted = [...teams].sort((a, b) => {
    if (a.score && b.score) return b.score.total - a.score.total;
    if (a.session && b.session) return b.session.revenue - a.session.revenue;
    return a.session ? -1 : 1;
  });

  const phaseBadge: Record<string, string> = {
    discovery: 'bg-purple-900/30 text-purple-300 border-purple-800',
    mvp: 'bg-blue-900/30 text-blue-300 border-blue-800',
    pivot: 'bg-amber-900/30 text-amber-300 border-amber-800',
    scale: 'bg-green-900/30 text-green-300 border-green-800',
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Class Dashboard</h1>
          <p className="text-zinc-400 mt-1">{courseTitle}</p>
        </div>
        <Link href={`/instructor/courses/${courseId}`}>
          <Button variant="outline" className="border-zinc-700 text-zinc-300">
            Back to Course
          </Button>
        </Link>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold text-zinc-200">{teams.length}</div>
            <div className="text-xs text-zinc-500">Total Teams</div>
          </CardContent>
        </Card>
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold text-zinc-200">{activeTeams.length}</div>
            <div className="text-xs text-zinc-500">Active Games</div>
          </CardContent>
        </Card>
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold text-zinc-200">Week {avgWeek}</div>
            <div className="text-xs text-zinc-500">Avg Progress</div>
          </CardContent>
        </Card>
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="py-4 text-center">
            <div className="text-2xl font-bold text-zinc-200">{formatCurrency(avgRevenue)}</div>
            <div className="text-xs text-zinc-500">Avg Revenue</div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-base text-zinc-300">Team Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sorted.map((team, rank) => (
              <div
                key={team.id}
                className="flex items-center gap-4 p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors"
              >
                <div className="text-lg font-bold text-zinc-500 w-8 text-center">
                  {rank + 1}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-zinc-200 truncate">{team.name}</span>
                    {team.session && (
                      <Badge variant="outline" className={`text-xs ${phaseBadge[team.session.phase] || ''}`}>
                        {team.session.phase}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-zinc-500 truncate">
                    {team.members.join(', ')}
                  </p>
                </div>

                {team.session ? (
                  <div className="flex items-center gap-6 text-right">
                    <div>
                      <div className="text-sm font-medium text-zinc-300">
                        {formatCurrency(team.session.revenue)}
                      </div>
                      <div className="text-xs text-zinc-600">Revenue</div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-zinc-300">
                        {formatCurrency(team.session.cash)}
                      </div>
                      <div className="text-xs text-zinc-600">Cash</div>
                    </div>
                    <div className="w-16">
                      <div className="text-xs text-zinc-500 mb-1">Wk {team.session.week}</div>
                      <Progress value={(team.session.week / 78) * 100} className="h-1.5" />
                    </div>
                    {team.score && (
                      <div>
                        <div className="text-sm font-bold text-zinc-200">{team.score.grade}</div>
                        <div className="text-xs text-zinc-600">{team.score.total}/100</div>
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-zinc-600">Not started</span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Channel performance comparison (for active teams) */}
      {activeTeams.length > 0 && (
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader>
            <CardTitle className="text-base text-zinc-300">Ethical Decisions Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {sorted.filter(t => t.session).map((team) => {
                const ethCount = team.session?.ethicalDecisions || 0;
                return (
                  <div key={team.id} className="flex items-center justify-between text-sm">
                    <span className="text-zinc-400">{team.name}</span>
                    <span className="text-zinc-300">
                      {ethCount} dilemma{ethCount !== 1 ? 's' : ''} faced
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-zinc-600 mt-3">
              Detailed ethical analysis available in each team&apos;s results page after game completion.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
