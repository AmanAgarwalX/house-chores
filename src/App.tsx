import { useEffect, useMemo, useRef, useState } from "react";
import { isConfigured } from "./firebase";
import {
  ensureTurnExists,
  seedChoresIfEmpty,
  subscribeChores,
  subscribeHistory,
  subscribeProfiles,
  subscribeTurn,
} from "./db";
import { useLocalProfileId } from "./hooks/useLocalProfileId";
import type { Chore, HistoryEntry, Profile, TurnState } from "./types";
import { Header } from "./components/Header";
import { ProfileSetup } from "./components/ProfileSetup";
import { ChoreBoard } from "./components/ChoreBoard";
import { ManageChores } from "./components/ManageChores";
import { History } from "./components/History";

type Tab = "board" | "history";

export default function App() {
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [chores, setChores] = useState<Chore[]>([]);
  const [turn, setTurn] = useState<TurnState | null>(null);
  const [turnLoaded, setTurnLoaded] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [localId, setLocalId] = useLocalProfileId();
  const [tab, setTab] = useState<Tab>("board");
  const [managing, setManaging] = useState(false);
  const healing = useRef(false);

  useEffect(() => {
    if (!isConfigured) return;
    seedChoresIfEmpty().catch((e) => console.error("Seed failed", e));
    const unsubs = [
      subscribeProfiles(setProfiles),
      subscribeChores(setChores),
      subscribeTurn((t) => {
        setTurn(t);
        setTurnLoaded(true);
      }),
      subscribeHistory(setHistory),
    ];
    return () => unsubs.forEach((u) => u());
  }, []);

  // Self-heal: if the meta/turn doc is missing but profiles exist (e.g. it was
  // deleted), recreate it so the rota isn't stuck. The transaction is a no-op
  // if the doc already came back.
  useEffect(() => {
    if (turn !== null) {
      healing.current = false;
      return;
    }
    if (turnLoaded && profiles && profiles.length > 0 && !healing.current) {
      healing.current = true;
      ensureTurnExists(profiles).catch((e) => console.error("ensureTurn failed", e));
    }
  }, [turn, turnLoaded, profiles]);

  const me = useMemo(
    () => profiles?.find((p) => p.id === localId) ?? null,
    [profiles, localId],
  );

  if (!isConfigured) return <ConfigNotice />;
  if (profiles === null) return <Splash />;

  // No identity chosen on this device yet (or the chosen profile was removed).
  if (!me) {
    return <ProfileSetup profiles={profiles} onPick={setLocalId} />;
  }

  return (
    <div className="app">
      <Header meName={me.name} onSwitchUser={() => setLocalId(null)} />

      <nav className="tabs">
        <button className={tab === "board" ? "active" : ""} onClick={() => setTab("board")}>
          Chores
        </button>
        <button className={tab === "history" ? "active" : ""} onClick={() => setTab("history")}>
          History
        </button>
      </nav>

      <main className="content">
        {tab === "board" ? (
          <ChoreBoard
            me={me}
            profiles={profiles}
            chores={chores}
            turn={turn}
            onManageChores={() => setManaging(true)}
          />
        ) : (
          <History history={history} me={me} />
        )}
      </main>

      {managing && <ManageChores chores={chores} onClose={() => setManaging(false)} />}
    </div>
  );
}

function Splash() {
  return (
    <div className="splash">
      <span className="header-logo big" aria-hidden>
        🧹
      </span>
      <p className="muted">Loading…</p>
    </div>
  );
}

function ConfigNotice() {
  return (
    <div className="splash">
      <div className="setup-card">
        <h1>Almost there</h1>
        <p className="muted">
          Add your Firebase web config to <code>.env</code> (see <code>.env.example</code>) or
          edit <code>src/firebase.ts</code>, then restart the dev server.
        </p>
      </div>
    </div>
  );
}
