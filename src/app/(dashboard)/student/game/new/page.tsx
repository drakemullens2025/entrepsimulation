'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { createInitialState } from '@/lib/engine';
import { DEFAULT_SCENARIO } from '@/lib/config/defaults';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import type { FoundingChoices } from '@/types/game';

export default function NewGamePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const teamId = searchParams.get('team');
  const courseId = searchParams.get('course');
  const supabase = createClient();

  const [choices, setChoices] = useState<FoundingChoices>({
    founder_background: 'business',
    has_cofounder: false,
    starting_network: 'none',
  });
  const [creating, setCreating] = useState(false);

  async function handleCreate() {
    if (!teamId || !courseId) {
      toast.error('Missing team or course information');
      return;
    }

    setCreating(true);
    try {
      const initialState = createInitialState(choices, DEFAULT_SCENARIO);

      const { data: session, error } = await supabase
        .from('game_sessions')
        .insert({
          team_id: teamId,
          course_id: courseId,
          founding_choices: choices,
          state: initialState,
          current_week: 1,
          current_phase: 'discovery',
          status: 'active',
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('Simulation started!');
      router.push(`/student/game/${session.id}`);
    } catch (err) {
      toast.error('Failed to start simulation');
      console.error(err);
    } finally {
      setCreating(false);
    }
  }

  const backgroundDescriptions: Record<string, string> = {
    design: 'Better website design & product photography from day one. Creative eye for aesthetics.',
    business: 'Stronger advisor relationships. Better at reading financial data and negotiating.',
    marketing: 'Start with 500 social followers and initial brand awareness. Know how to tell a story.',
    technical: 'Superior website quality. Can build tools and analytics faster.',
  };

  const networkDescriptions: Record<string, string> = {
    fashion: 'Start with a fashion industry advisor and supplier contact.',
    tech: 'Start with a tech mentor. Better initial website quality.',
    college: 'Start with college friends network. Initial social following boost.',
    none: 'No existing connections. Start completely fresh.',
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-100">Launch Your Brand</h1>
        <p className="text-zinc-400 mt-1">
          Configure your founding scenario. These choices affect your starting conditions and early advantages.
        </p>
      </div>

      {/* Founder Background */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-lg text-zinc-100">Founder Background</CardTitle>
          <CardDescription className="text-zinc-400">
            Your background affects your starting skills and blind spots.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select
            value={choices.founder_background}
            onValueChange={(v) => v && setChoices({ ...choices, founder_background: v as FoundingChoices['founder_background'] })}
          >
            <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-zinc-800 border-zinc-700">
              <SelectItem value="design">Design</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="technical">Technical</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-zinc-500">
            {backgroundDescriptions[choices.founder_background]}
          </p>
        </CardContent>
      </Card>

      {/* Co-founder */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-lg text-zinc-100">Co-founder</CardTitle>
          <CardDescription className="text-zinc-400">
            A co-founder adds capability but introduces coordination cost and equity split.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant={!choices.has_cofounder ? 'default' : 'outline'}
              className={!choices.has_cofounder ? '' : 'border-zinc-700 text-zinc-300'}
              onClick={() => setChoices({ ...choices, has_cofounder: false, cofounder_type: undefined })}
            >
              Solo Founder
            </Button>
            <Button
              variant={choices.has_cofounder ? 'default' : 'outline'}
              className={choices.has_cofounder ? '' : 'border-zinc-700 text-zinc-300'}
              onClick={() => setChoices({ ...choices, has_cofounder: true, cofounder_type: 'design' })}
            >
              With Co-founder
            </Button>
          </div>
          {choices.has_cofounder && (
            <div className="space-y-2">
              <Label className="text-zinc-300">Co-founder specialization</Label>
              <Select
                value={choices.cofounder_type || 'design'}
                onValueChange={(v) => v && setChoices({ ...choices, cofounder_type: v as FoundingChoices['cofounder_type'] })}
              >
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700">
                  <SelectItem value="design">Design</SelectItem>
                  <SelectItem value="business">Business</SelectItem>
                  <SelectItem value="marketing">Marketing</SelectItem>
                  <SelectItem value="technical">Technical</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-zinc-500">
                Choose a different background than yours for complementary skills. Equity split: 60/40.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Starting Network */}
      <Card className="border-zinc-800 bg-zinc-900">
        <CardHeader>
          <CardTitle className="text-lg text-zinc-100">Starting Network</CardTitle>
          <CardDescription className="text-zinc-400">
            Your existing connections determine early opportunities.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Select
            value={choices.starting_network}
            onValueChange={(v) => v && setChoices({ ...choices, starting_network: v as FoundingChoices['starting_network'] })}
          >
            <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-zinc-800 border-zinc-700">
              <SelectItem value="fashion">Fashion Industry</SelectItem>
              <SelectItem value="tech">Tech</SelectItem>
              <SelectItem value="college">College</SelectItem>
              <SelectItem value="none">None</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-sm text-zinc-500">
            {networkDescriptions[choices.starting_network]}
          </p>
        </CardContent>
      </Card>

      {/* Launch button */}
      <Button
        size="lg"
        className="w-full"
        onClick={handleCreate}
        disabled={creating}
      >
        {creating ? 'Launching...' : 'Launch Your Brand'}
      </Button>
    </div>
  );
}
