import { deleteHistoryEntry } from "../db";
import type { HistoryEntry, Profile } from "../types";

interface Props {
  history: HistoryEntry[];
  me: Profile;
}

const fmt = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function History({ history, me }: Props) {
  if (history.length === 0) {
    return <p className="muted center">No turns finished yet. History shows up here.</p>;
  }

  function handleDelete(entry: HistoryEntry) {
    const ok = window.confirm("Delete this history record? This can't be undone.");
    if (!ok) return;
    deleteHistoryEntry(entry.id).catch((e) =>
      alert(e instanceof Error ? e.message : "Could not delete record."),
    );
  }

  return (
    <ul className="history-list">
      {history.map((entry) => {
        const done = entry.chores.filter((c) => c.done).length;
        const total = entry.chores.length;
        const when = entry.completedAt ? fmt.format(entry.completedAt.toDate()) : "just now";
        const mine = entry.profileId === me.id;
        return (
          <li key={entry.id} className="history-item">
            <div className="history-head">
              <span className="history-name">{entry.profileName}</span>
              <div className="history-head-right">
                <span className="history-when">{when}</span>
                {mine && (
                  <button
                    className="delete-btn"
                    onClick={() => handleDelete(entry)}
                    aria-label="Delete this record"
                    title="Delete this record"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            <div className="history-sub">
              Turn #{entry.turnNumber} · {done}/{total} chores ticked
            </div>
            <div className="history-chips">
              {entry.chores.map((c) => (
                <span key={c.id} className={`chip ${c.done ? "chip-done" : "chip-skip"}`}>
                  {c.done ? "✓" : "○"} {c.title}
                </span>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
