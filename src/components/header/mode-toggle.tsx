"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

/**
 * Theme toggle component for switching between light and dark modes
 * @returns Toggle button with tooltip for theme switching
 */
const ModeToggle = () => {
  // resolvedTheme is what's on screen. theme can be "system", which would
  // make the first click on a dark system a no-op.
  const { resolvedTheme, setTheme } = useTheme();

  // Use useSyncExternalStore to check if we're mounted (avoids setState in useEffect)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  if (!mounted) return null;

  const isDark = resolvedTheme === "dark";
  const nextTheme = isDark ? "light" : "dark";

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant={"outline"}
            onClick={() => setTheme(nextTheme)}
            aria-label={`Switch to ${nextTheme} mode`}
            id="themeToggle"
          >
            {isDark ? (
              <Sun className="h-4 w-4" aria-label="Light Mode" />
            ) : (
              <Moon className="h-4 w-4" aria-label="Dark Mode" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Switch to {nextTheme} mode</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

ModeToggle.displayName = "ModeToggle";

export default ModeToggle;
