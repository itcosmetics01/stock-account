"use client";

import CameraPermissionHelp from "@/components/shared/scanner/CameraPermissionHelp";
import { Button } from "@/components/ui/button";
import type { ICameraScanner } from "@/hooks/useCameraScanner";
import { cn } from "@/lib/utils";
import type { ICameraStatus } from "@/utils/scanner/CameraScanner";

/** What to say when the camera can't scan. "denied" gets its own help screen. */
const PROBLEMS: Partial<Record<ICameraStatus, { message: string; canRetry: boolean }>> = {
  insecure: {
    message:
      "The camera only works when the app is opened over a secure (https) address. Take a photo or type the number instead.",
    canRetry: false,
  },
  "no-camera": {
    message: "No camera is available here. Take a photo or type the number instead.",
    canRetry: true,
  },
  busy: {
    message: "Another app is using the camera. Close it, then try again.",
    canRetry: true,
  },
  failed: {
    message: "The camera didn't start. Try again, or take a photo or type the number instead.",
    canRetry: true,
  },
  "no-decoder": {
    message:
      "The scanner couldn't load. Check your connection and try again, or type the number instead.",
    canRetry: true,
  },
};

interface ICameraViewProps {
  camera: ICameraScanner;
  /** What to do, shown under the frame while scanning. */
  hint: string;
  /** Replaces the hint, e.g. "Reading the photo…". */
  message?: string | undefined;
  className?: string;
}

/** The live camera picture with an aiming frame, or what to do when the camera can't scan. */
export default function CameraView({ camera, hint, message, className }: ICameraViewProps) {
  const { status, attachVideo, retry } = camera;
  const problem = PROBLEMS[status];
  const isLive = status === "starting" || status === "scanning";
  const liveText = status === "starting" ? "Starting the camera…" : hint;
  const announcement =
    message ??
    problem?.message ??
    (status === "denied" ? "The camera is blocked." : isLive ? liveText : "");

  return (
    <div className={cn("relative overflow-hidden bg-black", className)}>
      {/* Always rendered, so screen readers announce each change of status. */}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      {/* iPhones need playsInline and muted to play a camera stream inside the page. */}
      <video
        ref={attachVideo}
        playsInline
        muted
        autoPlay
        aria-hidden
        className={cn("absolute inset-0 size-full object-cover", !isLive && "invisible")}
      />

      {status === "denied" ? <CameraPermissionHelp onRetry={retry} /> : null}

      {problem ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="max-w-sm text-lg">{problem.message}</p>
          {problem.canRetry ? (
            <Button className="bg-white text-neutral-950 hover:bg-white/90" onClick={retry}>
              Try again
            </Button>
          ) : null}
        </div>
      ) : null}

      {isLive || message ? (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 p-6">
          {isLive ? (
            // The aiming frame. The shadow darkens everything around it.
            <div className="aspect-8/5 w-4/5 max-w-sm rounded-2xl border-4 border-white/90 shadow-[0_0_0_100vmax_rgb(0_0_0/0.35)]" />
          ) : null}
          <p
            aria-hidden
            className="max-w-sm rounded-2xl bg-black/70 px-4 py-2 text-center text-base"
          >
            {message ?? liveText}
          </p>
        </div>
      ) : null}
    </div>
  );
}
