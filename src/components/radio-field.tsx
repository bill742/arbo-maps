"use client";

import { type ReactNode, useId } from "react";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

interface RadioFieldProps<Value extends string> {
  /** Help text below the options. */
  children?: ReactNode;
  legend: string;
  onChange: (_value: Value) => void;
  options: readonly { label: string; value: Value }[];
  value: Value;
}

/**
 * A labelled row of radio buttons, for a choice between a few options.
 * @returns A fieldset with its legend, options and help text
 */
const RadioField = <Value extends string>({
  children,
  legend,
  onChange,
  options,
  value,
}: RadioFieldProps<Value>) => {
  const id = useId();

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm leading-none font-medium">{legend}</legend>
      <RadioGroup
        className="flex flex-wrap gap-x-6 gap-y-2 pt-2"
        onValueChange={(next) => onChange(next as Value)}
        value={value}
      >
        {options.map((option) => (
          <div className="flex items-center gap-2" key={option.value}>
            <RadioGroupItem id={`${id}-${option.value}`} value={option.value} />
            <Label className="font-normal" htmlFor={`${id}-${option.value}`}>
              {option.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
      {children}
    </fieldset>
  );
};

RadioField.displayName = "RadioField";

export default RadioField;
