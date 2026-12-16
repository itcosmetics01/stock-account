"use client";

import { CircleAlertIcon, RotateCwIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessageOf } from "@/utils/apiClient";

interface IQueryErrorProps {
  error: unknown;
  /** Loads the data again. */
  onRetry: () => void;
  title?: string;
}

/** Shown when a screen's data couldn't load, with a way to try again. */
export default function QueryError({
  error,
  onRetry,
  title = "Couldn't load this",
}: IQueryErrorProps) {
  return (
    <Alert variant="destructive" className="gap-2 p-4">
      <CircleAlertIcon aria-hidden />
      <AlertTitle className="text-base">{title}</AlertTitle>
      <AlertDescription className="text-base">
        <p>{errorMessageOf(error)}</p>
        <Button variant="outline" className="mt-3" onClick={onRetry}>
          <RotateCwIcon aria-hidden data-icon="inline-start" />
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  );
}
