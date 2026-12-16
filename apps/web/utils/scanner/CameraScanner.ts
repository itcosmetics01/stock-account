import { createReadConfirmer } from "@/utils/scanner/createReadConfirmer";
import { cropToImageData } from "@/utils/scanner/cropToImageData";
import { getBarcodeDetector, type IBarcodeDetector } from "@/utils/scanner/getBarcodeDetector";
import { getCentreCrop } from "@/utils/scanner/getCentreCrop";

export type ICameraStatus =
  /** Not started, or stopped. */
  | "idle"
  | "starting"
  | "scanning"
  /** Camera access was refused, by the person or a setting. */
  | "denied"
  /** Not on HTTPS (or localhost): browsers hide the camera there. */
  | "insecure"
  /** No camera, or none this browser can use. */
  | "no-camera"
  /** Another app is using the camera. */
  | "busy"
  /** The camera didn't start for another reason. */
  | "failed"
  /** The decoder couldn't load (the polyfill's .wasm, while offline and not cached yet). */
  | "no-decoder";

export interface ICameraState {
  status: ICameraStatus;
  hasTorch: boolean;
  isTorchOn: boolean;
}

export interface ICameraStartOptions {
  video: HTMLVideoElement;
  /** Keep scanning after a code (stocktake). Otherwise the camera stops at the first one. */
  continuous: boolean;
  /** A code that was read twice in a row. */
  onCode: (code: string) => void;
}

/** The back camera, in full HD when it has it. No microphone. */
const CAMERA_CONSTRAINTS: MediaStreamConstraints = {
  video: {
    facingMode: { ideal: "environment" },
    width: { ideal: 1920 },
    height: { ideal: 1080 },
  },
  audio: false,
};

/** About 8 decodes a second. */
const SCAN_INTERVAL_MS = 125;
/** Only the middle of the frame is decoded (80% of its width, 60% of its height), scaled down. */
const SCAN_REGION = { width: 0.8, height: 0.6 };
const SCAN_MAX_SIDE = 960;

export const INITIAL_CAMERA_STATE: ICameraState = {
  status: "idle",
  hasTorch: false,
  isTorchOn: false,
};

/** What a getUserMedia error means for the person. */
export const cameraStatusOfError = (error: unknown): ICameraStatus => {
  const name =
    typeof error === "object" && error !== null && "name" in error && typeof error.name === "string"
      ? error.name
      : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
    case "NotSupportedError":
      return "no-camera";
    case "NotReadableError":
    case "AbortError":
      return "busy";
    default:
      return "failed";
  }
};

type ITorchCapabilities = MediaTrackCapabilities & { torch?: boolean };
type ITorchConstraints = MediaTrackConstraintSet & { torch?: boolean };

const supportsTorch = (track: MediaStreamTrack): boolean =>
  typeof track.getCapabilities === "function" &&
  (track.getCapabilities() as ITorchCapabilities).torch === true;

const stopTracks = (stream: MediaStream): void => {
  for (const track of stream.getTracks()) track.stop();
};

/** Decodes the middle of the current video frame. Null when there's nothing (yet) to read. */
const readFrame = async (
  video: HTMLVideoElement,
  detector: IBarcodeDetector,
): Promise<string | null> => {
  if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0) return null;
  const crop = getCentreCrop(
    video.videoWidth,
    video.videoHeight,
    SCAN_REGION.width,
    SCAN_REGION.height,
  );
  try {
    const [barcode] = await detector.detect(
      cropToImageData(video, crop, { maxSide: SCAN_MAX_SIDE }),
    );
    return barcode && barcode.rawValue !== "" ? barcode.rawValue : null;
  } catch {
    return null; // A frame that can't be drawn or decoded is skipped.
  }
};

/**
 * The live scanner without React: starts the camera into a <video>, decodes the middle of the
 * frame about 8 times a second, applies the "seen twice" rule, and controls the torch. Its state
 * can be watched with `subscribe` and `getState` (see hooks/useCameraScanner.ts).
 */
export class CameraScanner {
  #state = INITIAL_CAMERA_STATE;
  readonly #listeners = new Set<() => void>();
  /** Every start and stop gets a new number. Async work from an older run sees it and stops. */
  #run = 0;
  #stream: MediaStream | null = null;
  #video: HTMLVideoElement | null = null;
  #timer: ReturnType<typeof setTimeout> | undefined;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  };

  getState = (): ICameraState => this.#state;

  #update(changes: Partial<ICameraState>): void {
    this.#state = { ...this.#state, ...changes };
    for (const listener of this.#listeners) listener();
  }

  async start({ video, continuous, onCode }: ICameraStartOptions): Promise<void> {
    this.stop();
    const run = this.#run;
    const isCurrentRun = () => run === this.#run;

    // `mediaDevices` is missing outside secure contexts, whatever TypeScript's types say.
    if (!window.isSecureContext || typeof navigator.mediaDevices?.getUserMedia !== "function") {
      this.#update({ status: "insecure" });
      return;
    }

    this.#update({ status: "starting", hasTorch: false, isTorchOn: false });
    // The decoder loads while the camera starts.
    const detectorReady = getBarcodeDetector();
    detectorReady.catch(() => undefined); // Handled below. This only avoids an unhandled rejection.

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
    } catch (error) {
      if (isCurrentRun()) this.#update({ status: cameraStatusOfError(error) });
      return;
    }
    if (!isCurrentRun()) {
      stopTracks(stream);
      return;
    }
    this.#stream = stream;
    this.#video = video;
    video.srcObject = stream;
    // Rejects if the scanner closes while it starts. The run check below covers that case.
    await video.play().catch(() => undefined);

    let detector: IBarcodeDetector;
    try {
      detector = await detectorReady;
    } catch {
      if (isCurrentRun()) {
        this.stop();
        this.#update({ status: "no-decoder" });
      }
      return;
    }
    if (!isCurrentRun()) return;

    const [track] = stream.getVideoTracks();
    this.#update({ status: "scanning", hasTorch: track !== undefined && supportsTorch(track) });
    const isReadTwice = createReadConfirmer();

    const scanNextFrame = async (): Promise<void> => {
      const startedAt = performance.now();
      const code = await readFrame(video, detector);
      if (!isCurrentRun()) return;
      if (code !== null && isReadTwice(code, Date.now())) {
        if (!continuous) {
          this.stop(); // The camera goes off as soon as the code is in.
          onCode(code);
          return;
        }
        onCode(code);
        if (!isCurrentRun()) return;
      }
      const wait = Math.max(0, SCAN_INTERVAL_MS - (performance.now() - startedAt));
      this.#timer = setTimeout(() => void scanNextFrame(), wait);
    };
    void scanNextFrame();
  }

  async setTorch(on: boolean): Promise<void> {
    const track = this.#stream?.getVideoTracks()[0];
    if (!track) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: on } as ITorchConstraints] });
      this.#update({ isTorchOn: on });
    } catch {
      this.#update({ hasTorch: false, isTorchOn: false });
    }
  }

  /**
   * Stops the camera and the scan loop. Safe to call at any time. A problem status ("denied"…)
   * stays, so its help stays on screen.
   */
  stop(): void {
    this.#run += 1;
    clearTimeout(this.#timer);
    if (this.#stream) stopTracks(this.#stream);
    this.#stream = null;
    if (this.#video) this.#video.srcObject = null;
    this.#video = null;
    const isActive = this.#state.status === "starting" || this.#state.status === "scanning";
    if (isActive || this.#state.hasTorch) {
      this.#update({
        status: isActive ? "idle" : this.#state.status,
        hasTorch: false,
        isTorchOn: false,
      });
    }
  }
}
