"use client";

import { useEffect } from "react";
import { useInstallApp } from "@/hooks/useInstallApp";
import { useSheet } from "@/hooks/useSheet";
import { hasDeviceFlag, setDeviceFlag } from "@/utils/pwa/deviceFlags";

/**
 * Safari on iPhone and iPad: opens the Add to Home Screen steps by itself, once per device. After
 * that they're under More → Install app.
 */
export default function AddToHomeScreenHint() {
  const { method } = useInstallApp();
  const { openSheet } = useSheet();

  useEffect(() => {
    if (method !== "homeScreen" || hasDeviceFlag("installHelpShown")) return;
    setDeviceFlag("installHelpShown");
    openSheet({ kind: "addToHomeScreen" });
  }, [method, openSheet]);

  return null;
}
