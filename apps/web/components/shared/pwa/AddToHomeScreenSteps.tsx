import { EllipsisIcon, ShareIcon, SquarePlusIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";

interface IStep {
  icon?: LucideIcon;
  text: ReactNode;
}

const STEPS: readonly IStep[] = [
  {
    icon: ShareIcon,
    text: (
      <>
        Tap <strong>Share</strong> in Safari. Don&apos;t see it? Tap{" "}
        <EllipsisIcon role="img" aria-label="More" className="inline size-5 align-text-bottom" />{" "}
        next to the address first.
      </>
    ),
  },
  {
    icon: SquarePlusIcon,
    text: (
      <>
        Tap <strong>Add to Home Screen</strong>. You may need to scroll down to see it.
      </>
    ),
  },
  {
    text: (
      <>
        Tap <strong>Add</strong>. From now on, open Stock from your Home Screen.
      </>
    ),
  },
];

/**
 * Safari on iPhone and iPad has no install button: the app is added with Share → Add to Home
 * Screen. Opened once by itself (AddToHomeScreenHint), and from "Install app" on More.
 */
export default function AddToHomeScreenSteps({ onDone }: { onDone: () => void }) {
  return (
    <>
      <SheetBody className="flex flex-col gap-5">
        <p className="text-lg">
          Put Stock on your Home Screen and it opens full screen, like any other app.
        </p>
        <ol className="flex flex-col gap-4">
          {STEPS.map(({ icon: Icon, text }, index) => (
            <li key={index} className="flex items-start gap-3 text-base">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted font-semibold tabular-nums"
              >
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 pt-1">{text}</span>
              {Icon ? <Icon aria-hidden className="mt-1 size-6 shrink-0" /> : null}
            </li>
          ))}
        </ol>
      </SheetBody>
      <SheetFooter>
        <Button size="lg" onClick={onDone}>
          Got it
        </Button>
      </SheetFooter>
    </>
  );
}
