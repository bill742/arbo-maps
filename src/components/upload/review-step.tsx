"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { RoleChoice } from "@/lib/csv/mapping";
import type { ValidationResult } from "@/lib/csv/validate";
import type { Review } from "@/lib/use-import-flow";
import type { DisplayDirection } from "@/types/budget";

import PreviewTable from "./preview-table";
import ReviewStatus from "./review-status";

interface ReviewStepProps {
  direction: DisplayDirection;
  onCancel: () => void;
  onDirectionChange: (_direction: DisplayDirection) => void;
  onImport: () => void;
  onRoleChange: (_index: number, _choice: RoleChoice) => void;
  onTitleChange: (_title: string) => void;
  review: Review;
  title: string;
  validation: ValidationResult;
}

const DIRECTIONS: { label: string; value: DisplayDirection }[] = [
  { label: "Left to right", value: "ltr" },
  { label: "Right to left", value: "rtl" },
];

/**
 * The second step: name the dataset, pick its direction, check each column's
 * role and see what's wrong, if anything.
 * @returns The settings, file preview and status
 */
const ReviewStep = ({
  direction,
  onCancel,
  onDirectionChange,
  onImport,
  onRoleChange,
  onTitleChange,
  review,
  title,
  validation,
}: ReviewStepProps) => {
  const { columns, fileName, parsed } = review;

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-3 sm:items-center">
        <div className="flex flex-1 flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-foreground font-semibold break-all">
              {fileName}
            </p>
            <p className="text-muted-foreground text-sm">
              {parsed.rows.length} rows · {columns.length} columns
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={onCancel} variant="outline">
              Choose another file
            </Button>
            <Button onClick={onImport}>Import</Button>
          </div>
        </div>
        <Button
          aria-label="Close file"
          onClick={onCancel}
          size="icon"
          variant="ghost"
        >
          <X aria-hidden="true" />
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="dataset-title">Title</Label>
          <Input
            id="dataset-title"
            maxLength={120}
            onChange={(event) => onTitleChange(event.target.value)}
            value={title}
          />
        </div>
        <fieldset className="space-y-2">
          <legend className="text-sm leading-none font-medium">
            Display direction
          </legend>
          <RadioGroup
            className="flex flex-wrap gap-x-6 gap-y-2 pt-2"
            onValueChange={(value) =>
              onDirectionChange(value as DisplayDirection)
            }
            value={direction}
          >
            {DIRECTIONS.map((option) => (
              <div className="flex items-center gap-2" key={option.value}>
                <RadioGroupItem
                  id={`direction-${option.value}`}
                  value={option.value}
                />
                <Label
                  className="font-normal"
                  htmlFor={`direction-${option.value}`}
                >
                  {option.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
          <p className="text-muted-foreground text-xs">
            Right to left suits data in Arabic, Hebrew and similar scripts. It
            changes the table and chart, not the rest of the site.
          </p>
        </fieldset>
      </div>

      <section aria-labelledby="columns-heading" className="space-y-3">
        <div>
          <h2
            className="text-foreground text-lg font-semibold"
            id="columns-heading"
          >
            Columns
          </h2>
          <p className="text-muted-foreground text-sm">
            Each column&apos;s role was guessed from its contents. Change any
            that are wrong. Levels go from broadest (Level 1) to most detailed.
          </p>
        </div>
        <PreviewTable
          columns={columns}
          direction={direction}
          issues={validation.issues}
          onRoleChange={onRoleChange}
          parsed={parsed}
        />
      </section>

      <ReviewStatus rowCount={parsed.rows.length} validation={validation} />
    </div>
  );
};

ReviewStep.displayName = "ReviewStep";

export default ReviewStep;
