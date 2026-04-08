// Supabase query helpers for game data

import type { SupabaseClient } from '@supabase/supabase-js';
import type { FoundingChoices, GameState } from '@/types/game';

export async function getGameSession(supabase: SupabaseClient, sessionId: string) {
  const { data, error } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();
  if (error) throw error;
  return data;
}

export async function getGameSessionByTeamAndCourse(
  supabase: SupabaseClient,
  teamId: string,
  courseId: string
) {
  const { data, error } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('team_id', teamId)
    .eq('course_id', courseId)
    .single();
  if (error && error.code !== 'PGRST116') throw error; // PGRST116 = no rows
  return data;
}

export async function createGameSession(
  supabase: SupabaseClient,
  params: {
    team_id: string;
    course_id: string;
    founding_choices: FoundingChoices;
    state: GameState;
    random_seed?: number;
  }
) {
  const { data, error } = await supabase
    .from('game_sessions')
    .insert({
      team_id: params.team_id,
      course_id: params.course_id,
      founding_choices: params.founding_choices,
      state: params.state,
      random_seed: params.random_seed ?? Math.floor(Math.random() * 2147483647),
      current_week: 1,
      current_phase: 'discovery',
      status: 'active',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateGameSession(
  supabase: SupabaseClient,
  sessionId: string,
  updates: { state?: GameState; current_week?: number; current_phase?: string; status?: string }
) {
  const { data, error } = await supabase
    .from('game_sessions')
    .update(updates)
    .eq('id', sessionId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getTurns(supabase: SupabaseClient, sessionId: string) {
  const { data, error } = await supabase
    .from('turns')
    .select('*')
    .eq('session_id', sessionId)
    .order('week', { ascending: true });
  if (error) throw error;
  return data;
}

export async function getLatestTurn(supabase: SupabaseClient, sessionId: string) {
  const { data, error } = await supabase
    .from('turns')
    .select('*')
    .eq('session_id', sessionId)
    .order('week', { ascending: false })
    .limit(1)
    .single();
  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function createTurn(
  supabase: SupabaseClient,
  params: {
    session_id: string;
    week: number;
    phase: string;
    decisions: unknown[];
    journal_entry: string;
    state_before: GameState;
    state_after: GameState;
    events_fired: unknown[];
  }
) {
  const { data, error } = await supabase
    .from('turns')
    .insert({
      ...params,
      processing_status: 'pending',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateTurnNarrative(
  supabase: SupabaseClient,
  turnId: string,
  narrative: unknown,
  status: 'complete' | 'error' = 'complete'
) {
  const { error } = await supabase
    .from('turns')
    .update({ narrative, processing_status: status })
    .eq('id', turnId);
  if (error) throw error;
}
