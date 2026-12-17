"use client";

import { ChevronRightIcon, DownloadIcon, SmartphoneIcon } from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/shared/PageHeader";
import { useInstallApp } from "@/hooks/useInstallApp";
import { useIsOwner } from "@/hooks/useIsOwner";
import { useSheet } from "@/hooks/useSheet";
import { MORE_LINKS } from "../_config/moreLinks";
import DisplaySettings from "./DisplaySettings";

const ROW_CLASS_NAME =
  "flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset";

/**
 * Purchases, Shipments, Expenses, Settings, the Excel export, Install app (until it's installed),
 * and the display choices: light or dark, taka or euros.
 */
export default function MoreScreen() {
  const isOwner = useIsOwner();
  const { openSheet } = useSheet();
  const { method: installMethod, install } = useInstallApp();

  return (
    <>
      <PageHeader title="More" />
      <ul className="divide-y overflow-hidden rounded-2xl border">
        {MORE_LINKS.map(({ href, label, description, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className={ROW_CLASS_NAME}>
              <Icon aria-hidden className="size-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{label}</span>
                <span className="block text-sm text-muted-foreground">{description}</span>
              </span>
              <ChevronRightIcon aria-hidden className="size-5 text-muted-foreground" />
            </Link>
          </li>
        ))}
        {isOwner ? (
          <li>
            <button
              type="button"
              className={ROW_CLASS_NAME}
              onClick={() => openSheet({ kind: "export" })}
            >
              <DownloadIcon aria-hidden className="size-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">Export</span>
                <span className="block text-sm text-muted-foreground">
                  Download everything as Excel
                </span>
              </span>
            </button>
          </li>
        ) : null}
        {installMethod ? (
          <li>
            <button type="button" className={ROW_CLASS_NAME} onClick={() => void install()}>
              <SmartphoneIcon aria-hidden className="size-6 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">Install app</span>
                <span className="block text-sm text-muted-foreground">
                  {installMethod === "homeScreen"
                    ? "Add Stock to your Home Screen"
                    : "Open Stock from your home screen"}
                </span>
              </span>
            </button>
          </li>
        ) : null}
      </ul>
      <DisplaySettings />
    </>
  );
}
