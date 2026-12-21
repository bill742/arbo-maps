import { FORMAT_RULES } from "@/lib/csv-format";
import { cn } from "@/lib/utils";

/**
 * Every format rule, whether breaking it is an error or a warning, and how to
 * fix it.
 * @returns A list of rules
 */
const RulesList = () => (
  <ul className="space-y-3">
    {FORMAT_RULES.map((rule) => (
      <li className="border-border rounded-lg border p-4" key={rule.id}>
        <span
          className={cn(
            "inline-block rounded px-1.5 py-0.5 text-xs font-medium",
            rule.severity === "error"
              ? "bg-destructive text-destructive-foreground"
              : "bg-highlight/15 text-foreground"
          )}
        >
          {rule.severity === "error" ? "Error" : "Warning"}
        </span>
        <p className="text-foreground mt-2">{rule.rule}</p>
        <p className="mt-2 text-sm">
          <span className="text-foreground font-medium">To fix: </span>
          {rule.fix}
        </p>
      </li>
    ))}
  </ul>
);

RulesList.displayName = "RulesList";

export default RulesList;
