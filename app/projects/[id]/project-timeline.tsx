import { formatDate } from "@/lib/dates";
import { plural } from "@/lib/plural";
import type { Timeline } from "@/lib/project-timeline";

// Project timeline (Nov 30, Cecilia Ye): one bar per week on the way to Day 1, in the
// status colors (green done, red overdue, navy still to do), with today and Day 1 marked.
// Read-only. Heights and positions are computed, the one place inline styles are allowed.
export default function ProjectTimeline({ timeline, dayOne }: { timeline: Timeline; dayOne: string }) {
  const { weeks, most, todayIndex, dayOneIndex } = timeline;
  const pct = (n: number) => `${(n / most) * 100}%`;
  const at = (i: number) => `${((i + 0.5) / weeks.length) * 100}%`;
  return (
    <figure className="timeline">
      <figcaption className="visually-hidden">Tasks due each week, from the first task to Day 1.</figcaption>
      <div className="timeline-chart">
        <ol className="timeline-bars">
          {weeks.map((w) => {
            const total = w.done + w.overdue + w.open;
            const label = `Week of ${formatDate(w.start)}: ${plural(total, "task")}${w.done ? `, ${w.done} done` : ""}${w.overdue ? `, ${w.overdue} overdue` : ""}`;
            return (
              <li key={w.start} title={label} aria-label={label}>
                {total > 0 && (
                  <span className="timeline-stack" style={{ height: pct(total) }}>
                    {w.open > 0 && <span className="timeline-open" style={{ flexGrow: w.open }} />}
                    {w.overdue > 0 && <span className="timeline-overdue" style={{ flexGrow: w.overdue }} />}
                    {w.done > 0 && <span className="timeline-done" style={{ flexGrow: w.done }} />}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {todayIndex >= 0 && <span className="timeline-today" style={{ left: at(todayIndex) }}><span>Today</span></span>}
        {dayOneIndex >= 0 && (
          <span className="timeline-dayone" style={{ left: at(dayOneIndex) }}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="5.5" fill="var(--white)" stroke="var(--navy)" strokeWidth="3" />
              <circle cx="8" cy="8" r="5.5" fill="none" stroke="var(--sky)" strokeWidth="3" strokeDasharray="4.32 4.32" transform="rotate(-22 8 8)" />
            </svg>
            <span>Day 1</span>
          </span>
        )}
      </div>
      <div className="timeline-axis small muted">
        <span>{formatDate(weeks[0].start)}</span>
        <span className="timeline-key">
          <span><i className="timeline-done" />Done</span>
          <span><i className="timeline-overdue" />Overdue</span>
          <span><i className="timeline-open" />To do</span>
        </span>
        <span>{dayOneIndex === weeks.length - 1 ? `Day 1 ${formatDate(dayOne)}` : formatDate(weeks[weeks.length - 1].start)}</span>
      </div>
    </figure>
  );
}
