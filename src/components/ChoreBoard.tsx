import { useState } from "react";
import { completeTurn, toggleChore } from "../db";
import type { Chore, Profile, TurnState } from "../types";

interface Props {
  me: Profile;
  profiles: Profile[];
  chores: Chore[];
  turn: TurnState | null;
  onManageChores: () => void;
}

export function ChoreBoard({ me, profiles, chores, turn, onManageChores }: Props) {
  const [completing, setCompleting] = useState(false);

  if (!turn || !turn.currentProfileId) {
    return <p className="muted center">Setting up the rota…</p>;
  }

  const currentProfile = profiles.find((p) => p.id === turn.currentProfileId);
  const isMyTurn = turn.currentProfileId === me.id;
  const doneCount = chores.filter((c) => turn.checked?.[c.id]).length;
  const allDone = chores.length > 0 && doneCount === chores.length;

  async function handleToggle(chore: Chore) {
    if (!isMyTurn) return;
    await toggleChore(chore.id, !turn!.checked?.[chore.id]);
  }

  async function handleComplete() {
    if (!isMyTurn) return;
    if (!allDone) {
      const ok = window.confirm(
        `${doneCount} of ${chores.length} chores ticked. Hand the turn over anyway?`,
      );
      if (!ok) return;
    }
    setCompleting(true);
    try {
      await completeTurn(profiles, chores);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not pass the turn.");
    } finally {
      setCompleting(false);
    }
  }

  return (
    <div className="board">
      <div className={`turn-banner ${isMyTurn ? "mine" : ""}`}>
        {isMyTurn ? (
          <>
            <strong>Your turn</strong>
            <span>Turn #{turn.turnNumber} · tick off what you've done</span>
          </>
        ) : (
          <>
            <strong>{currentProfile?.name ?? "Someone"}'s turn</strong>
            <span>Turn #{turn.turnNumber} · waiting for them to finish</span>
          </>
        )}
      </div>

      <div className="progress-row">
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: chores.length ? `${(doneCount / chores.length) * 100}%` : "0%" }}
          />
        </div>
        <span className="progress-label">
          {doneCount}/{chores.length}
        </span>
      </div>

      <ul className="chore-list">
        {chores.map((chore) => {
          const checked = !!turn.checked?.[chore.id];
          return (
            <li
              key={chore.id}
              className={`chore ${checked ? "done" : ""} ${isMyTurn ? "" : "readonly"}`}
              onClick={() => handleToggle(chore)}
            >
              <span className={`tick ${checked ? "on" : ""}`} aria-hidden>
                {checked ? "✓" : ""}
              </span>
              <span className="chore-text">
                <span className="chore-title">{chore.title}</span>
                {chore.note && <span className="chore-note">{chore.note}</span>}
              </span>
            </li>
          );
        })}
        {chores.length === 0 && (
          <li className="muted center">No chores yet — add some with “Edit chores”.</li>
        )}
      </ul>

      <div className="board-actions">
        <button className="secondary-btn" onClick={onManageChores}>
          Edit chores
        </button>
        {isMyTurn && (
          <button
            className="primary-btn big"
            onClick={handleComplete}
            disabled={completing || chores.length === 0}
          >
            {completing ? "Handing over…" : "All done →"}
          </button>
        )}
      </div>
    </div>
  );
}
