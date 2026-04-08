// Database types matching Supabase schema

import type { GameState, FoundingChoices, Phase, GameStatus, TurnDecision, NarrativeContent } from './game';
import type { ScenarioConfig } from './scenario';
import type { UserRole } from './game';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'created_at'>;
        Update: Partial<Omit<Profile, 'id'>>;
      };
      scenarios: {
        Row: Scenario;
        Insert: Omit<Scenario, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<Scenario, 'id'>>;
      };
      courses: {
        Row: Course;
        Insert: Omit<Course, 'id' | 'created_at'>;
        Update: Partial<Omit<Course, 'id'>>;
      };
      teams: {
        Row: Team;
        Insert: Omit<Team, 'id' | 'created_at'>;
        Update: Partial<Omit<Team, 'id'>>;
      };
      team_members: {
        Row: TeamMember;
        Insert: TeamMember;
        Update: Partial<TeamMember>;
      };
      game_sessions: {
        Row: GameSessionRow;
        Insert: Omit<GameSessionRow, 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Omit<GameSessionRow, 'id'>>;
      };
      turns: {
        Row: TurnRow;
        Insert: Omit<TurnRow, 'id' | 'created_at'>;
        Update: Partial<Omit<TurnRow, 'id'>>;
      };
    };
  };
}

export interface Profile {
  id: string;
  display_name: string;
  role: UserRole;
  created_at: string;
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  config: ScenarioConfig;
  created_by: string;
  is_template: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  instructor_id: string;
  scenario_id: string;
  title: string;
  description: string;
  invite_code: string;
  settings: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
}

export interface Team {
  id: string;
  course_id: string;
  name: string;
  created_at: string;
}

export interface TeamMember {
  team_id: string;
  user_id: string;
  role: 'lead' | 'member';
  joined_at: string;
}

export interface GameSessionRow {
  id: string;
  team_id: string;
  course_id: string;
  current_week: number;
  current_phase: Phase;
  status: GameStatus;
  state: GameState;
  founding_choices: FoundingChoices;
  random_seed: number;
  created_at: string;
  updated_at: string;
}

export interface TurnRow {
  id: string;
  session_id: string;
  week: number;
  phase: Phase;
  decisions: TurnDecision[];
  journal_entry: string;
  state_before: GameState;
  state_after: GameState;
  events_fired: Array<{ event_id: string; data: Record<string, unknown> }>;
  narrative: NarrativeContent | null;
  processing_status: 'pending' | 'processing' | 'complete' | 'error';
  created_at: string;
}
