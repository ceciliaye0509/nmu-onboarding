import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { checkSignedInUser } from "@/lib/access";
import { hasSignInCredentials, SESSION_HOURS } from "@/lib/auth-options";
import { REFUSAL_MESSAGES, safeCallbackUrl, signInAvailable } from "@/lib/sign-in";
import { SignInButton, SignOutButton } from "./sign-in-button";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

// The only page that works without signing in (middleware.ts).
// Google says who someone is; the Airtable Users table decides whether they may come in.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const { error, callbackUrl } = await searchParams;
  const target = safeCallbackUrl(callbackUrl);
  const configured = hasSignInCredentials();
  const available = signInAvailable(process.env.NEXTAUTH_URL, (await headers()).get("host"), configured);

  if (!available) {
    return (
      <main className="login">
        <h2>Sign in</h2>
        <p className="error">{configured ? REFUSAL_MESSAGES["not-configured"] : REFUSAL_MESSAGES["not-set-up"]}</p>
        {configured && process.env.NEXTAUTH_URL && (
          <p><a href={`${process.env.NEXTAUTH_URL.replace(/\/$/, "")}/login`}>Go to the main address</a></p>
        )}
      </main>
    );
  }

  // Already signed in: go on if they still have access, otherwise say why not.
  let email = "";
  let message = error ? REFUSAL_MESSAGES[error as keyof typeof REFUSAL_MESSAGES] ?? REFUSAL_MESSAGES.failed : "";
  let allowed = false;
  try {
    const check = await checkSignedInUser();
    email = check.email;
    if (check.result?.ok) allowed = true;
    else if (check.result) message = REFUSAL_MESSAGES[check.result.reason];
  } catch {
    message = "The user list could not be read from Airtable. Please try again in a minute.";
  }
  if (allowed) redirect(target);

  return (
    <main className="login">
      <h2>Sign in</h2>
      {message && <p className="error" role="alert">{message}</p>}
      {email ? (
        <>
          <p>You are signed in as <strong>{email}</strong>. Sign out to try a different Google account.</p>
          <p><SignOutButton /></p>
        </>
      ) : (
        <>
          <p>Use the Google account whose email is on the NMU Onboarding user list.</p>
          <p><SignInButton callbackUrl={target} /></p>
        </>
      )}
      <p className="muted small">
        You stay signed in for {SESSION_HOURS} hours. The app only receives your name and email address from Google.
      </p>
    </main>
  );
}
