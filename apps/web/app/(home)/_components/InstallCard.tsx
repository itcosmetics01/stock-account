"use client";

import { SmartphoneIcon } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { useInstallApp } from "@/hooks/useInstallApp";
import { hasDeviceFlag, setDeviceFlag } from "@/utils/pwa/deviceFlags";

/**
 * "Install the app", on browsers with their own install dialog (Chrome, Edge, Samsung Internet).
 * "Not now", or closing the dialog, hides it on this device; More → Install app stays.
 * (iPhone and iPad get the Add to Home Screen steps instead, once.)
 */
export default function InstallCard() {
  const { method, install } = useInstallApp();
  const titleId = useId();
  // Read once on the client. The card never shows while hydrating (`method` is null then), so the
  // server's `false` can't differ from what the page shows.
  const [isDismissed, setIsDismissed] = useState(() => hasDeviceFlag("installCardDismissed"));

  if (method !== "prompt" || isDismissed) return null;

  const dismiss = () => {
    setDeviceFlag("installCardDismissed");
    setIsDismissed(true);
  };

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex items-start gap-3">
        <SmartphoneIcon aria-hidden className="mt-0.5 size-6 shrink-0" />
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-semibold">
            Install the app
          </h2>
          <p className="text-base text-muted-foreground">
            Open Stock from your home screen, full screen.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button
          onClick={async () => {
            if ((await install()) === "dismissed") dismiss();
          }}
        >
          Install app
        </Button>
        <Button variant="outline" onClick={dismiss}>
          Not now
        </Button>
      </div>
    </section>
  );
}
