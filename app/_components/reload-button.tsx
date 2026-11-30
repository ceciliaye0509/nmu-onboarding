"use client";

// Reloads the current page, for "Could not load this page".
export default function ReloadButton() {
  return (
    <button type="button" className="button-primary" onClick={() => window.location.reload()}>
      Try again
    </button>
  );
}
