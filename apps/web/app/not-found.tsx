import { SearchXIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import EmptyState from "@/components/shared/EmptyState";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center p-6">
      <EmptyState
        icon={SearchXIcon}
        title="This page doesn't exist"
        description="It may have been deleted, or the link is wrong."
        action={
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Go to Home
          </Link>
        }
      />
    </main>
  );
}
