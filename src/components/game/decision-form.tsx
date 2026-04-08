'use client';

import { useState, useMemo } from 'react';
import { useGameStore } from '@/lib/store/game-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { estimateDecisionCost } from '@/lib/engine';
import { formatCurrency } from '@/lib/engine/utils';
import type { ActionConfig, DecisionCategory, SegmentConfig, ActionParamOption } from '@/types/scenario';
import type { GameState, TurnDecision } from '@/types/game';
import { toast } from 'sonner';

interface DecisionFormProps {
  action: ActionConfig;
  category: DecisionCategory;
  segments: SegmentConfig[];
  state: GameState;
}

export function DecisionForm({ action, category, segments, state }: DecisionFormProps) {
  const [expanded, setExpanded] = useState(false);
  const [params, setParams] = useState<Record<string, unknown>>({});
  const addDecision = useGameStore((s) => s.addDecision);
  const pendingDecisions = useGameStore((s) => s.pendingDecisions);

  // Build resolved params for cost estimation (resolve select options to full objects)
  const resolvedParams = useMemo(() => {
    const resolved: Record<string, unknown> = { ...params };
    for (const [key, paramDef] of Object.entries(action.params)) {
      if (paramDef.type === 'select' && params[key]) {
        const selectedId = params[key] as string;
        const allOptions = paramDef.options_from === 'segments'
          ? segments.map((s) => ({ id: s.id, name: s.name }))
          : paramDef.options;
        const option = allOptions.find((o) => o.id === selectedId);
        if (option) resolved[key] = option;
      }
    }
    return resolved;
  }, [params, action.params, segments]);

  // Live unit cost breakdown for create_product action
  const productCostBreakdown = useMemo(() => {
    if (action.id !== 'create_product' || !expanded) return null;

    const quality = resolvedParams.quality as { unit_cost_mult?: number } | undefined;
    const sizeRange = resolvedParams.size_range as { cost_mult?: number } | undefined;
    const production = resolvedParams.production as { cost_mult?: number; lead_weeks?: number } | undefined;
    const units = Number(resolvedParams.units) || 25;

    const baseCost = 15;
    const qualityMult = quality?.unit_cost_mult ?? 1;
    const sizeMult = sizeRange?.cost_mult ?? 1;
    const prodMult = production?.cost_mult ?? 1;

    const unitCost = Math.round(baseCost * qualityMult * prodMult * sizeMult * 100) / 100;
    const totalProductionCost = Math.round(unitCost * units);

    // Suggested retail price range based on standard markup tiers
    const minMarkup = 2.5;
    const maxMarkup = 5;
    const suggestedMin = Math.round(unitCost * minMarkup);
    const suggestedMax = Math.round(unitCost * maxMarkup);

    const leadWeeks = production?.lead_weeks ?? 8;

    return { baseCost, qualityMult, sizeMult, prodMult, unitCost, totalProductionCost, units, suggestedMin, suggestedMax, leadWeeks };
  }, [action.id, expanded, resolvedParams]);

  // Estimate cost based on current params
  const estimate = useMemo(() => {
    if (!expanded) return null;
    return estimateDecisionCost(action, resolvedParams, state);
  }, [expanded, action, resolvedParams, state]);

  // Calculate projected cash after all queued decisions + this one
  const queuedCashCost = useMemo(() => {
    return pendingDecisions.reduce((total, d) => {
      // Simple heuristic: look for cash effects in queued decisions
      // This is approximate — the real calculation happens in the engine
      const cost = (d.params.cost as number) || 0;
      const count = (d.params.count as number) || 1;
      return total + (cost * count);
    }, 0);
  }, [pendingDecisions]);

  function handleAdd() {
    const decision: TurnDecision = {
      action_id: action.id,
      category_id: category.id,
      params: { ...params },
    };

    // Resolve param references for select options (copy option object into params)
    for (const [key, paramDef] of Object.entries(action.params)) {
      if (paramDef.type === 'select' && params[key]) {
        const selectedId = params[key] as string;
        const allOptions = paramDef.options_from === 'segments'
          ? segments.map((s) => ({ id: s.id, name: s.name }))
          : paramDef.options;
        const option = allOptions.find((o) => o.id === selectedId);
        if (option) {
          decision.params[key] = option;
        }
      }
    }

    addDecision(decision);
    setParams({});
    setExpanded(false);
    toast.success(`Added: ${action.name}`);
  }

  // Count same-category decisions already queued
  const sameCategoryCount = pendingDecisions.filter(d => d.category_id === category.id).length;
  const cooldownLabel = sameCategoryCount === 0 ? null
    : sameCategoryCount === 1 ? '85% effectiveness (2nd in category)'
    : sameCategoryCount === 2 ? '70% effectiveness (3rd in category)'
    : `55% effectiveness (${sameCategoryCount + 1}th in category)`;

  const hasParams = Object.keys(action.params).length > 0;

  if (!expanded) {
    return (
      <button
        className="w-full flex items-center justify-between p-3 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors text-left group"
        onClick={() => setExpanded(true)}
      >
        <div>
          <span className="text-sm font-medium text-zinc-200 group-hover:text-zinc-100">
            {action.name}
          </span>
          {action.description && (
            <p className="text-xs text-zinc-500 mt-0.5">{action.description}</p>
          )}
        </div>
        <span className="text-xs text-zinc-600 group-hover:text-zinc-400">+</span>
      </button>
    );
  }

  return (
    <div className="p-3 rounded-lg bg-zinc-800 border border-zinc-700 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <h4 className="text-sm font-medium text-zinc-200">{action.name}</h4>
          {action.description && (
            <p className="text-xs text-zinc-500 mt-0.5">{action.description}</p>
          )}
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="text-zinc-500 hover:text-zinc-300 h-7 text-xs"
          onClick={() => { setExpanded(false); setParams({}); }}
        >
          Cancel
        </Button>
      </div>

      {hasParams && (
        <div className="space-y-3">
          {Object.entries(action.params).map(([key, paramDef]) => (
            <div key={key} className="space-y-1.5">
              <Label className="text-xs text-zinc-400 capitalize">{key.replace(/_/g, ' ')}</Label>

              {paramDef.type === 'select' && (
                <Select
                  value={(params[key] as string) || ''}
                  onValueChange={(v) => v && setParams({ ...params, [key]: v })}
                >
                  <SelectTrigger className="bg-zinc-900 border-zinc-700 text-zinc-100 h-9 text-sm">
                    <SelectValue placeholder={`Select ${key}...`} />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700">
                    {(paramDef.options_from === 'segments'
                      ? segments.map((s) => ({ id: s.id, name: s.name } as ActionParamOption))
                      : paramDef.options
                    ).map((option) => (
                      <SelectItem key={option.id} value={option.id} className="text-sm">
                        <div>
                          <span>{option.name}</span>
                          {option.cost !== undefined && (
                            <span className="text-zinc-500 ml-2">({formatCurrency(option.cost)})</span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {paramDef.type === 'number' && (
                <Input
                  type="number"
                  min={paramDef.min}
                  max={paramDef.max}
                  step={paramDef.step || 1}
                  value={params[key] !== undefined ? String(params[key]) : String(paramDef.min)}
                  onChange={(e) => setParams({ ...params, [key]: e.target.value === '' ? '' : Number(e.target.value) })}
                  onBlur={() => {
                    const v = Number(params[key]);
                    if (isNaN(v) || params[key] === '') setParams({ ...params, [key]: paramDef.min });
                  }}
                  className="bg-zinc-900 border-zinc-700 text-zinc-100 h-9 text-sm"
                />
              )}

              {paramDef.type === 'currency' && (
                <Input
                  type="number"
                  min={paramDef.min}
                  max={paramDef.max}
                  step={1}
                  value={params[key] !== undefined ? String(params[key]) : String(paramDef.min)}
                  onChange={(e) => setParams({ ...params, [key]: e.target.value === '' ? '' : Number(e.target.value) })}
                  onBlur={() => {
                    const v = Number(params[key]);
                    if (isNaN(v) || params[key] === '') setParams({ ...params, [key]: paramDef.min });
                  }}
                  className="bg-zinc-900 border-zinc-700 text-zinc-100 h-9 text-sm"
                />
              )}

              {paramDef.type === 'text' && (
                <Input
                  type="text"
                  maxLength={paramDef.max_length}
                  value={(params[key] as string) || ''}
                  onChange={(e) => setParams({ ...params, [key]: e.target.value })}
                  className="bg-zinc-900 border-zinc-700 text-zinc-100 h-9 text-sm"
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Product Unit Cost Breakdown */}
      {productCostBreakdown && (
        <div className="bg-blue-950/30 rounded border border-blue-900/40 p-2.5 space-y-2">
          <p className="text-xs text-blue-400 uppercase tracking-wider font-medium">Unit Cost Breakdown</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
            <span className="text-zinc-500">Base fabric cost</span>
            <span className="text-zinc-300 text-right">${productCostBreakdown.baseCost}</span>
            <span className="text-zinc-500">Quality multiplier</span>
            <span className="text-zinc-300 text-right">×{productCostBreakdown.qualityMult}</span>
            <span className="text-zinc-500">Size range multiplier</span>
            <span className="text-zinc-300 text-right">×{productCostBreakdown.sizeMult}</span>
            <span className="text-zinc-500">Production multiplier</span>
            <span className="text-zinc-300 text-right">×{productCostBreakdown.prodMult}</span>
          </div>
          <div className="border-t border-blue-900/30 pt-1.5 space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-zinc-400 font-medium">Unit cost</span>
              <span className="text-zinc-100 font-semibold">{formatCurrency(productCostBreakdown.unitCost)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">Total ({productCostBreakdown.units} units)</span>
              <span className="text-red-400 font-medium">-{formatCurrency(productCostBreakdown.totalProductionCost)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">Suggested retail price</span>
              <span className="text-green-400">${productCostBreakdown.suggestedMin}–${productCostBreakdown.suggestedMax}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-zinc-500">Delivery</span>
              <span className="text-zinc-400">~{productCostBreakdown.leadWeeks} weeks</span>
            </div>
          </div>
        </div>
      )}

      {/* Impact Preview */}
      {estimate && (estimate.cashCost > 0 || estimate.energyCost > 0) && (
        <div className="bg-zinc-900/80 rounded border border-zinc-700/50 p-2.5 space-y-1.5">
          <p className="text-xs text-zinc-500 uppercase tracking-wider">Estimated Impact</p>
          <div className="flex gap-4 text-xs">
            {estimate.cashCost > 0 && (
              <div>
                <span className="text-zinc-500">Cost: </span>
                <span className="text-red-400">-{formatCurrency(estimate.cashCost)}</span>
              </div>
            )}
            {estimate.energyCost > 0 && (
              <div>
                <span className="text-zinc-500">Energy: </span>
                <span className="text-amber-400">-{Math.round(estimate.energyCost)}</span>
              </div>
            )}
          </div>
          <div className="text-xs">
            <span className="text-zinc-500">Cash after: </span>
            <span className={state.cash - queuedCashCost - estimate.cashCost < 0 ? 'text-red-400' : 'text-zinc-300'}>
              {formatCurrency(Math.max(0, state.cash - queuedCashCost - estimate.cashCost))}
            </span>
          </div>
          {cooldownLabel && (
            <div className="text-xs text-amber-400/80">
              {cooldownLabel}
            </div>
          )}
        </div>
      )}

      <Button size="sm" className="w-full" onClick={handleAdd}>
        Add to Queue
      </Button>
    </div>
  );
}
