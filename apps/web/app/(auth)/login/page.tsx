import type { Metadata } from "next";
import { Suspense } from "react";
import LoginForm from "../_components/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Stock &amp; Sales</h1>
        <p className="mt-1 text-base text-muted-foreground">Sign in to your shop.</p>
      </div>
      {/* The form reads ?next= from the URL. */}
      <Suspense>
        <LoginForm />
      </Suspense>
      <p className="mt-8 text-sm text-muted-foreground">
        No account? Ask the shop owner to add you in Settings.
      </p>
    </>
  );
}
