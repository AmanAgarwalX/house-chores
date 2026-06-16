import { useState } from "react";
import { MAX_PARTICIPANTS, APP_NAME } from "../config";
import { createProfile } from "../db";
import type { Profile } from "../types";

interface Props {
  profiles: Profile[];
  onPick: (id: string) => void;
}

export function ProfileSetup({ profiles, onPick }: Props) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slotsLeft = MAX_PARTICIPANTS - profiles.length;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    if (profiles.some((p) => p.name.toLowerCase() === trimmed.toLowerCase())) {
      setError("Someone already has that name — pick them above instead.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const id = await createProfile(trimmed);
      onPick(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  return (
    <div className="setup">
      <div className="setup-card">
        <span className="header-logo big" aria-hidden>
          🧹
        </span>
        <h1>{APP_NAME}</h1>
        <p className="muted">Who are you?</p>

        {profiles.length > 0 && (
          <div className="identity-list">
            {profiles.map((p) => (
              <button key={p.id} className="identity-btn" onClick={() => onPick(p.id)}>
                I'm {p.name}
              </button>
            ))}
          </div>
        )}

        {slotsLeft > 0 ? (
          <form onSubmit={handleCreate} className="setup-form">
            {profiles.length > 0 && <div className="divider">or add yourself</div>}
            <input
              autoFocus={profiles.length === 0}
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={24}
              disabled={busy}
            />
            <button type="submit" className="primary-btn" disabled={busy || !name.trim()}>
              {busy ? "Creating…" : "Create profile"}
            </button>
          </form>
        ) : (
          <p className="muted small">
            The house is full ({MAX_PARTICIPANTS}/{MAX_PARTICIPANTS}). Tap who you are above.
          </p>
        )}

        {error && <p className="error">{error}</p>}
      </div>
    </div>
  );
}
