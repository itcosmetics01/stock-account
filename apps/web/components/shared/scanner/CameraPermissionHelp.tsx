import { Button } from "@/components/ui/button";

/** How to turn the camera back on, for iPhone and Android, and the fallbacks below it. */
export default function CameraPermissionHelp({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 overflow-y-auto p-5 text-base">
      <h3 className="text-lg font-semibold">The camera is blocked</h3>
      <p className="mt-1 text-white/80">
        Allow the camera for this app, then tap Try again. Or take a photo, or type the number, with
        the buttons below.
      </p>

      <h4 className="mt-5 font-semibold">iPhone</h4>
      <ol className="mt-1 list-decimal space-y-1 pl-5 text-white/90">
        <li>
          In Safari, tap <strong>aA</strong> in the address bar, then{" "}
          <strong>Website Settings</strong>, and set <strong>Camera</strong> to{" "}
          <strong>Allow</strong>.
        </li>
        <li>
          Using the app from your Home Screen? Open <strong>Settings</strong>, go to{" "}
          <strong>Safari</strong> (in newer iOS: <strong>Apps → Safari</strong>), tap{" "}
          <strong>Camera</strong> and choose <strong>Allow</strong>.
        </li>
      </ol>

      <h4 className="mt-5 font-semibold">Android</h4>
      <ol className="mt-1 list-decimal space-y-1 pl-5 text-white/90">
        <li>
          In Chrome, tap the icon to the left of the address, then <strong>Permissions</strong>, and
          turn on <strong>Camera</strong>.
        </li>
        <li>
          Using the installed app? Press and hold its icon, tap <strong>App info</strong>, then{" "}
          <strong>Permissions → Camera → Allow</strong>.
        </li>
      </ol>

      <Button className="mt-6 bg-white text-neutral-950 hover:bg-white/90" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
