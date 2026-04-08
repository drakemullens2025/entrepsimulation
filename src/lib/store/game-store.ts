import { create } from 'zustand';
import type { TurnDecision } from '@/types/game';

interface GameStore {
  // Pending decisions for current turn (before submission)
  pendingDecisions: TurnDecision[];
  journalEntry: string;

  // UI state
  isSubmitting: boolean;
  showNarrativePanel: boolean;
  activeTab: string;

  // Actions
  addDecision: (decision: TurnDecision) => void;
  removeDecision: (index: number) => void;
  updateDecision: (index: number, decision: TurnDecision) => void;
  clearDecisions: () => void;
  setJournalEntry: (entry: string) => void;
  setIsSubmitting: (val: boolean) => void;
  setShowNarrativePanel: (val: boolean) => void;
  setActiveTab: (tab: string) => void;
  reset: () => void;
}

export const useGameStore = create<GameStore>((set) => ({
  pendingDecisions: [],
  journalEntry: '',
  isSubmitting: false,
  showNarrativePanel: false,
  activeTab: 'decisions',

  addDecision: (decision) =>
    set((s) => ({ pendingDecisions: [...s.pendingDecisions, decision] })),

  removeDecision: (index) =>
    set((s) => ({
      pendingDecisions: s.pendingDecisions.filter((_, i) => i !== index),
    })),

  updateDecision: (index, decision) =>
    set((s) => ({
      pendingDecisions: s.pendingDecisions.map((d, i) => (i === index ? decision : d)),
    })),

  clearDecisions: () => set({ pendingDecisions: [], journalEntry: '' }),

  setJournalEntry: (entry) => set({ journalEntry: entry }),
  setIsSubmitting: (val) => set({ isSubmitting: val }),
  setShowNarrativePanel: (val) => set({ showNarrativePanel: val }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  reset: () =>
    set({
      pendingDecisions: [],
      journalEntry: '',
      isSubmitting: false,
      showNarrativePanel: false,
      activeTab: 'decisions',
    }),
}));
