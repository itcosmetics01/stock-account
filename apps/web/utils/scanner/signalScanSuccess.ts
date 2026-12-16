/** The short beep and buzz that confirm a scan. */

let audioContext: AudioContext | undefined;

/**
 * Browsers only let a page make sound after the user has interacted with it, and iPhones only
 * when the sound is unlocked close to a tap. Call this when a scanner opens (right after the tap
 * that opened it), so the beep can play later.
 */
export const primeScanSound = (): void => {
  try {
    audioContext ??= new AudioContext();
    if (audioContext.state === "suspended") void audioContext.resume().catch(() => undefined);
  } catch {
    // No Web Audio: the scan still works, silently.
  }
};

const beep = (context: AudioContext): void => {
  const start = context.currentTime;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = 1_760;
  // A quick fade in and out, so the beep doesn't click.
  volume.gain.setValueAtTime(0.0001, start);
  volume.gain.exponentialRampToValueAtTime(0.25, start + 0.01);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
  oscillator.connect(volume).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + 0.13);
};

/** A 60 ms buzz (phones that support it) and a short beep (when sound is unlocked). */
export const signalScanSuccess = (): void => {
  // Not every browser can vibrate (Safari can't), whatever TypeScript's types say.
  if (typeof navigator.vibrate === "function") navigator.vibrate(60);
  if (audioContext?.state === "running") beep(audioContext);
};
