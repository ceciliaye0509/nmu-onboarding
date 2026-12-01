"use client";
import { createContext, useContext, useState, type ReactNode } from "react";

// A form inside a panel can close it (its Cancel button), Nov 30.
const ClosePanel = createContext<(() => void) | null>(null);
export function usePanelClose() { return useContext(ClosePanel); }

/**
 * A row of buttons; each opens one form under it, one at a time (Nov 17,
 * Cecilia Ye; replaces a stack of folded sections). Closed forms stay mounted,
 * so what someone typed is kept if they switch back.
 */
export default function ActionPanels({ title, panels }: { title?: string; panels: { key: string; label: string; node: ReactNode }[] }) {
  const [open, setOpen] = useState("");
  if (panels.length === 0) return null;
  return <div className="action-panels">
    {title && <h3>{title}</h3>}
    <div className="action-buttons">
      {panels.map(p => <button key={p.key} type="button" className={open === p.key ? "button-primary" : "button-secondary"} aria-expanded={open === p.key} onClick={() => setOpen(current => current === p.key ? "" : p.key)}>{p.label}</button>)}
    </div>
    <ClosePanel.Provider value={() => setOpen("")}>
      {panels.map(p => <div key={p.key} className="reveal" hidden={open !== p.key}>{p.node}</div>)}
    </ClosePanel.Provider>
  </div>;
}
