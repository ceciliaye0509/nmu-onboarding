import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { getViewerId } from "@/lib/access";
import { authOptions, hasSignInCredentials, SESSION_HOURS } from "@/lib/auth-options";
import { REFUSAL_MESSAGES, signInAvailable } from "@/lib/sign-in";
import { SignInButton, SignOutButton } from "./sign-in-button";

export const dynamic = "force-dynamic";

// The only page that works without signing in.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const { error, callbackUrl } = await searchParams;
  const host = (await headers()).get("host");
  const available = signInAvailable(process.env.NEXTAUTH_URL, host, hasSignInCredentials());

  // Already signed in and still allowed in: go straight to the app.
  const session = available ? await getServerSession(authOptions) : null;
  if (session?.user?.email && (await getViewerId())) redirect("/my-work");

  const target = callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") ? callbackUrl : "/my-work";
  const message = error ? REFUSAL_MESSAGES[error as keyof typeof REFUSAL_MESSAGES] ?? REFUSAL_MESSAGES.failed : "";

  return (
    <main>
      <h2>Sign in</h2>
      {!available ? (
        <p className="error">{REFUSAL_MESSAGES["not-configured"]}</p>
      ) : (
        <>
          {message && <p className="error" role="alert">{message}</p>}
          {session?.user?.email && !message && (
            <p className="error" role="alert">
              {session.user.email} does not have access to NMU Onboarding. Ask an Admin to check the Users table.
            </p>
          )}
          <p>Use the Google account whose email is on the NMU Onboarding user list.</p>
          <p>
            {session?.user?.email ? <SignOutButton /> : <SignInButton callbackUrl={target} />}
          </p>
          <p className="muted small">
            You stay signed in for {SESSION_HOURS} hours. The app only reads your name and email address from Google.
          </p>
        </>
      )}
    </main>
  );
}
