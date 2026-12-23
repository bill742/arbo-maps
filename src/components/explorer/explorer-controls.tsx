"use client";

import RadioField from "@/components/radio-field";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROOT_NAMES } from "@/lib/csv/build-tree";
import { DIRECTION_OPTIONS } from "@/lib/direction-options";
import type { ViewChange } from "@/lib/explorer-view";
import type { BudgetTreeKey, DisplayDirection } from "@/types/budget";

interface ExplorerControlsProps {
  direction: DisplayDirection;
  onDirectionChange: (_direction: DisplayDirection) => void;
  onSelect: (_change: ViewChange) => void;
  period?: string;
  periods: string[];
  tree: BudgetTreeKey;
  trees: BudgetTreeKey[];
}

/**
 * Which tree and period to show, and the display direction. A choice with only
 * one option is left out.
 * @returns A row of form controls
 */
const ExplorerControls = ({
  direction,
  onDirectionChange,
  onSelect,
  period,
  periods,
  tree,
  trees,
}: ExplorerControlsProps) => (
  <div className="flex flex-wrap items-start gap-x-10 gap-y-6">
    {trees.length > 1 && (
      <RadioField
        legend="Show"
        onChange={(next) => onSelect({ tree: next })}
        options={trees.map((key) => ({ label: ROOT_NAMES[key], value: key }))}
        value={tree}
      />
    )}
    {periods.length > 1 && (
      <div className="space-y-2">
        <Label htmlFor="explorer-period">Period</Label>
        <Select
          onValueChange={(next) => onSelect({ period: next })}
          value={period}
        >
          <SelectTrigger className="min-w-36" id="explorer-period" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {periods.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    )}
    <RadioField
      legend="Display direction"
      onChange={onDirectionChange}
      options={DIRECTION_OPTIONS}
      value={direction}
    />
  </div>
);

ExplorerControls.displayName = "ExplorerControls";

export default ExplorerControls;
