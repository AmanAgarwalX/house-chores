import { useState } from "react";
import { addChore, deleteChore, reorderChores, updateChore } from "../db";
import type { Chore } from "../types";

interface Props {
  chores: Chore[];
  onClose: () => void;
}

export function ManageChores({ chores, onClose }: Props) {
  const [newTitle, setNewTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    try {
      await addChore(newTitle, newNote, chores.length);
      setNewTitle("");
      setNewNote("");
    } finally {
      setBusy(false);
    }
  }

  async function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= chores.length) return;
    const next = [...chores];
    [next[index], next[target]] = [next[target], next[index]];
    await reorderChores(next);
  }

  function saveField(chore: Chore, field: "title" | "note", value: string) {
    const trimmed = value.trim();
    if (field === "title" && !trimmed) return; // don't allow blanking the title
    if (chore[field] === trimmed || (chore[field] ?? "") === trimmed) return;
    updateChore(chore.id, { [field]: trimmed });
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Edit chores</h2>
          <button className="link-btn" onClick={onClose}>
            Done
          </button>
        </div>

        <ul className="edit-list">
          {chores.map((chore, i) => (
            <li key={chore.id} className="edit-row">
              <div className="reorder">
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                  ↑
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === chores.length - 1}
                  aria-label="Move down"
                >
                  ↓
                </button>
              </div>
              <div className="edit-fields">
                <input
                  key={`t-${chore.id}-${chore.title}`}
                  defaultValue={chore.title}
                  className="edit-title"
                  placeholder="Chore"
                  maxLength={80}
                  onBlur={(e) => saveField(chore, "title", e.target.value)}
                />
                <input
                  key={`n-${chore.id}-${chore.note ?? ""}`}
                  defaultValue={chore.note ?? ""}
                  className="edit-note"
                  placeholder="Note (optional)"
                  maxLength={80}
                  onBlur={(e) => saveField(chore, "note", e.target.value)}
                />
              </div>
              <button
                className="delete-btn"
                onClick={() => deleteChore(chore.id)}
                aria-label={`Delete ${chore.title}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        <form className="add-chore" onSubmit={handleAdd}>
          <input
            type="text"
            placeholder="New chore"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            maxLength={80}
          />
          <input
            type="text"
            placeholder="Note (optional)"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            maxLength={80}
          />
          <button type="submit" className="primary-btn" disabled={busy || !newTitle.trim()}>
            Add
          </button>
        </form>
      </div>
    </div>
  );
}
