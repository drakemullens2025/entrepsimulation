import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default async function HistoryPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: turns } = await supabase
    .from('turns')
    .select('id, week, phase, decisions, journal_entry, events_fired, narrative, processing_status, created_at')
    .eq('session_id', sessionId)
    .order('week', { ascending: false });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-zinc-100">Turn History</h1>
        <Link href={`/student/game/${sessionId}`}>
          <Button variant="outline" className="border-zinc-700 text-zinc-300">Back to Game</Button>
        </Link>
      </div>

      {!turns || turns.length === 0 ? (
        <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
          <CardContent className="py-8 text-center">
            <p className="text-zinc-500">No turns completed yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {turns.map((turn) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const decisions = (turn.decisions as any[]) || [];
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const narrative = turn.narrative as { dashboard_summary?: string } | null;

            return (
              <Card key={turn.id} className="border-zinc-800 bg-zinc-900">
                <CardContent className="py-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-300">
                      Week {turn.week}
                    </Badge>
                    <Badge variant="outline" className="text-xs border-zinc-700 text-zinc-500">
                      {turn.phase}
                    </Badge>
                    {turn.processing_status === 'complete' && (
                      <Badge variant="outline" className="text-xs border-green-800 text-green-400">
                        AI narrative ready
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="text-sm text-zinc-400">
                      <span className="text-zinc-500">Decisions: </span>
                      {decisions.map((d, i) => (
                        <span key={i}>
                          {i > 0 && ', '}
                          <span className="text-zinc-300">{(d.action_id || '').replace(/_/g, ' ')}</span>
                        </span>
                      ))}
                    </div>

                    {narrative?.dashboard_summary && (
                      <p className="text-sm text-zinc-500 italic">{narrative.dashboard_summary}</p>
                    )}

                    {turn.journal_entry && (
                      <div className="mt-2 p-2 rounded bg-zinc-800/50 text-sm text-zinc-400">
                        <span className="text-zinc-600 text-xs">Journal: </span>
                        {turn.journal_entry}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
