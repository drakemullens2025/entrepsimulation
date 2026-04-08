'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useGameStore } from '@/lib/store/game-store';
import type { EthicalDilemmaConfig } from '@/types/scenario';
import type { EthicalDecision } from '@/types/game';
import { toast } from 'sonner';

interface EthicalDilemmaProps {
  dilemma: EthicalDilemmaConfig;
  alreadyResolved: boolean;
  pastDecision?: EthicalDecision;
}

export function EthicalDilemma({ dilemma, alreadyResolved, pastDecision }: EthicalDilemmaProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const addDecision = useGameStore((s) => s.addDecision);

  if (alreadyResolved && pastDecision) {
    return (
      <Card className="border-amber-900/50 bg-amber-950/10">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base text-amber-300">Ethical Dilemma: {dilemma.name}</CardTitle>
            <Badge variant="outline" className="text-xs border-amber-800 text-amber-400">Resolved</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-zinc-400">
            You chose: <span className="text-zinc-200">{pastDecision.choice_id.replace(/_/g, ' ')}</span>
          </p>
          {pastDecision.consequence_description && (
            <p className="text-sm text-zinc-500 mt-1">{pastDecision.consequence_description}</p>
          )}
        </CardContent>
      </Card>
    );
  }

  function handleSubmit() {
    if (!selectedOption) return;

    addDecision({
      action_id: 'ethical_dilemma_response',
      category_id: 'ethical',
      params: { choice_id: selectedOption, dilemma_id: dilemma.id },
    });

    toast.success('Ethical choice queued');
  }

  return (
    <Card className="border-amber-900/50 bg-gradient-to-b from-amber-950/20 to-zinc-900">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs border-amber-800 text-amber-400 bg-amber-900/30">
            Ethical Dilemma
          </Badge>
        </div>
        <CardTitle className="text-lg text-amber-200 mt-2">{dilemma.name}</CardTitle>
        <p className="text-sm text-zinc-400 mt-1">{dilemma.description}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {dilemma.options.map((option) => (
          <button
            key={option.id}
            onClick={() => setSelectedOption(option.id)}
            className={`w-full text-left p-4 rounded-lg border transition-all ${
              selectedOption === option.id
                ? 'border-amber-600 bg-amber-900/20'
                : 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-600'
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="text-sm font-medium text-zinc-200">{option.name}</span>
                <p className="text-xs text-zinc-500 mt-1">{option.description}</p>
              </div>
              {selectedOption === option.id && (
                <div className="w-4 h-4 rounded-full bg-amber-500 flex-shrink-0 mt-0.5" />
              )}
            </div>
          </button>
        ))}

        {selectedOption && (
          <Button
            className="w-full mt-2 bg-amber-700 hover:bg-amber-600"
            onClick={handleSubmit}
          >
            Confirm Choice
          </Button>
        )}

        <p className="text-xs text-zinc-600 text-center">
          Your choice may have immediate or delayed consequences. Outcomes are not always predictable.
        </p>
      </CardContent>
    </Card>
  );
}
