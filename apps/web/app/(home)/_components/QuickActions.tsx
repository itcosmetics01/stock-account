"use client";

import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";
import { QUICK_ACTIONS } from "../_config/quickActions";

/** Shortcuts that open the forms as bottom sheets. */
export default function QuickActions() {
  const { openSheet } = useSheet();

  return (
    <section aria-label="Quick actions" className="grid grid-cols-3 gap-2">
      {QUICK_ACTIONS.map((action, index) => {
        const Icon = action.icon;
        return (
          <Button
            key={action.label}
            variant={index < 4 ? "secondary" : "outline"}
            className="h-auto min-h-20 flex-col gap-1.5 rounded-xl py-3 text-[15px] whitespace-normal [&_svg:not([class*='size-'])]:size-6"
            onClick={() => openSheet(action.sheet)}
          >
            <Icon aria-hidden />
            {index < 4 ? action.label : `+ ${action.label}`}
          </Button>
        );
      })}
    </section>
  );
}
