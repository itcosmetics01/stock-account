import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CameraScanner,
  INITIAL_CAMERA_STATE,
  type ICameraState,
} from "@/utils/scanner/CameraScanner";

interface IUseCameraScannerOptions {
  /** Whether the camera should be on: off while typing a number or reading a photo. */
  enabled: boolean;
  /** Keep scanning after a code (stocktake). Otherwise the camera stops at the first one. */
  continuous?: boolean;
  /** A code that was read twice in a row. */
  onCode: (code: string) => void;
}

export interface ICameraScanner extends ICameraState {
  /** The <video> element's ref callback: `<video ref={camera.attachVideo} />`. */
  attachVideo: (video: HTMLVideoElement | null) => void;
  setTorch: (on: boolean) => void;
  /** Starts the camera again, after the person has allowed it or closed the other app. */
  retry: () => void;
}

/**
 * The live camera scanner for a component. The camera is on while `enabled`, and it is stopped
 * when the page is hidden (another app, a locked phone) and on unmount.
 *
 *   const camera = useCameraScanner({ enabled: true, onCode: (code) => ... });
 *   <video ref={camera.attachVideo} playsInline muted autoPlay />
 */
export function useCameraScanner({
  enabled,
  continuous = false,
  onCode,
}: IUseCameraScannerOptions): ICameraScanner {
  const [scanner] = useState(() => new CameraScanner());
  const state = useSyncExternalStore(
    scanner.subscribe,
    scanner.getState,
    () => INITIAL_CAMERA_STATE,
  );
  // State rather than a ref: the scanner renders in a portal, so the <video> can mount a render later.
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [startCount, setStartCount] = useState(0);

  // The latest onCode, without restarting the camera whenever the parent re-renders.
  const onCodeRef = useRef(onCode);
  useLayoutEffect(() => {
    onCodeRef.current = onCode;
  });

  useEffect(() => {
    if (!enabled || !video) return;
    const start = () =>
      void scanner.start({ video, continuous, onCode: (code) => onCodeRef.current(code) });
    const onVisibilityChange = () => {
      if (document.hidden) scanner.stop();
      else start();
    };
    start();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      scanner.stop();
    };
  }, [scanner, video, enabled, continuous, startCount]);

  return {
    ...state,
    attachVideo: setVideo,
    setTorch: (on) => void scanner.setTorch(on),
    retry: () => setStartCount((count) => count + 1),
  };
}
