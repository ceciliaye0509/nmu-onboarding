"use client";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// A form's submit button that says it is working and cannot be clicked twice
// while the form is being saved (Nov 22, UI consistency pass). Use it inside a
// <form action={...}> whose action is a server action.
export default function SubmitButton({ children, pendingText = "Saving…", className = "button-primary", disabled = false }: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={disabled || pending} aria-busy={pending || undefined}>
      {pending ? pendingText : children}
    </button>
  );
}
