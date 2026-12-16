"use client";

import {
  CameraIcon,
  FlashlightIcon,
  FlashlightOffIcon,
  KeyboardIcon,
  ScanBarcodeIcon,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import CameraView from "@/components/shared/scanner/CameraView";
import ScannerDialog from "@/components/shared/scanner/ScannerDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCameraScanner } from "@/hooks/useCameraScanner";
import { decodePhoto } from "@/utils/scanner/decodePhoto";
import { getBarcodeDetector } from "@/utils/scanner/getBarcodeDetector";
import { primeScanSound, signalScanSuccess } from "@/utils/scanner/signalScanSuccess";

interface IBarcodeScannerProps {
  /** Called once, with the code that was scanned, read from a photo or typed. */
  onResult: (code: string) => void;
  onClose: () => void;
  title?: string;
}

type IPhotoState = "idle" | "reading" | "failed";

const CONTROL_CLASS =
  "h-auto min-h-16 flex-1 flex-col gap-1 rounded-xl bg-white/10 py-2 text-sm text-white hover:bg-white/20 hover:text-white aria-pressed:bg-white aria-pressed:text-neutral-950 [&_svg:not([class*='size-'])]:size-6";

/**
 * The full-screen scanner: the live camera, with the torch, "take a photo" and "type the number"
 * as fallbacks. Render it only while scanning:
 *
 *   {isScanning && <BarcodeScanner onResult={handleCode} onClose={() => setIsScanning(false)} />}
 */
export default function BarcodeScanner({
  onResult,
  onClose,
  title = "Scan barcode",
}: IBarcodeScannerProps) {
  const [isTyping, setIsTyping] = useState(false);
  const [photoState, setPhotoState] = useState<IPhotoState>("idle");
  const [isDone, setIsDone] = useState(false);
  const isDoneRef = useRef(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const finish = (code: string, { signal }: { signal: boolean }) => {
    if (isDoneRef.current) return;
    isDoneRef.current = true;
    setIsDone(true);
    if (signal) signalScanSuccess();
    onResult(code);
  };

  const camera = useCameraScanner({
    enabled: !isTyping && photoState !== "reading" && !isDone,
    onCode: (code) => finish(code, { signal: true }),
  });

  // Opened by a tap, so this is the moment the beep can be unlocked.
  useEffect(() => primeScanSound(), []);

  const readPhoto = async (photo: File) => {
    setPhotoState("reading");
    try {
      const code = await decodePhoto(photo, await getBarcodeDetector());
      setPhotoState(code ? "idle" : "failed");
      if (code) finish(code, { signal: true });
    } catch {
      setPhotoState("failed");
    }
  };

  return (
    <ScannerDialog title={title} onRequestClose={onClose}>
      {isTyping ? (
        <TypedCodeForm
          onSubmit={(code) => finish(code, { signal: false })}
          onUseCamera={() => setIsTyping(false)}
        />
      ) : (
        <>
          <CameraView
            camera={camera}
            hint="Point the camera at the barcode"
            message={photoState === "reading" ? "Reading the photo…" : undefined}
            className="flex-1"
          />
          {photoState === "failed" ? (
            <p role="alert" className="px-4 pt-3 text-base text-white">
              Couldn&apos;t read a barcode in that photo. Take it closer, with the barcode in the
              middle, or type the number.
            </p>
          ) : null}
          <div className="flex gap-2 p-3">
            {camera.hasTorch ? (
              <Button
                variant="ghost"
                className={CONTROL_CLASS}
                aria-pressed={camera.isTorchOn}
                onClick={() => camera.setTorch(!camera.isTorchOn)}
              >
                {camera.isTorchOn ? (
                  <FlashlightOffIcon aria-hidden />
                ) : (
                  <FlashlightIcon aria-hidden />
                )}
                Light
              </Button>
            ) : null}
            <Button
              variant="ghost"
              className={CONTROL_CLASS}
              disabled={photoState === "reading"}
              onClick={() => photoInputRef.current?.click()}
            >
              <CameraIcon aria-hidden />
              Take a photo
            </Button>
            <Button variant="ghost" className={CONTROL_CLASS} onClick={() => setIsTyping(true)}>
              <KeyboardIcon aria-hidden />
              Type the number
            </Button>
          </div>
          {/* Opens the phone's camera app. On a computer it picks an image file. */}
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            hidden
            onChange={(event) => {
              const photo = event.target.files?.[0];
              event.target.value = ""; // So the same photo can be picked again.
              if (photo) void readPhoto(photo);
            }}
          />
        </>
      )}
    </ScannerDialog>
  );
}

interface ITypedCodeFormProps {
  onSubmit: (code: string) => void;
  onUseCamera: () => void;
}

/** "Type the number": for a code that won't scan, or when there's no camera. */
function TypedCodeForm({ onSubmit, onUseCamera }: ITypedCodeFormProps) {
  const [typedCode, setTypedCode] = useState("");
  const inputId = useId();

  return (
    <form
      className="flex flex-1 flex-col bg-background text-foreground"
      onSubmit={(event) => {
        event.preventDefault();
        // The scanner is portalled, but React still bubbles events up the component tree: without
        // this, submitting here would also submit the form whose product picker opened it.
        event.stopPropagation();
        const code = typedCode.trim();
        if (code) onSubmit(code);
      }}
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 p-5">
        <label htmlFor={inputId} className="flex items-center gap-2 text-base font-medium">
          <KeyboardIcon aria-hidden className="size-5" />
          Type the number under the barcode
        </label>
        <Input
          id={inputId}
          value={typedCode}
          onChange={(event) => setTypedCode(event.target.value)}
          autoFocus
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          className="h-14 text-xl tracking-wider"
        />
        <Button type="submit" size="lg" disabled={typedCode.trim() === ""}>
          Use this barcode
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={onUseCamera}>
          <ScanBarcodeIcon aria-hidden data-icon="inline-start" />
          Use the camera
        </Button>
      </div>
    </form>
  );
}
