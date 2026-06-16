import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { DEFAULT_CHORES } from "./config";
import type { Chore, HistoryEntry, Profile, TurnState } from "./types";

const TURN_DOC = doc(db, "meta", "turn");

/* ------------------------------------------------------------------ */
/* Profiles                                                            */
/* ------------------------------------------------------------------ */

export function subscribeProfiles(cb: (profiles: Profile[]) => void) {
  const q = query(collection(db, "profiles"), orderBy("order", "asc"));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Profile, "id">) })));
    },
    (err) => console.error("profiles listener error:", err),
  );
}

export async function createProfile(name: string): Promise<string> {
  // `order` = current head count, so the rotation follows join order.
  const snap = await getDocs(collection(db, "profiles"));
  const order = snap.size;
  const ref = await addDoc(collection(db, "profiles"), {
    name: name.trim(),
    order,
    createdAt: serverTimestamp(),
  });
  // The very first person to join holds the first turn.
  if (order === 0) {
    await setDoc(
      TURN_DOC,
      { currentProfileId: ref.id, checked: {}, turnNumber: 1 },
      { merge: true },
    );
  }
  return ref.id;
}

/* ------------------------------------------------------------------ */
/* Chores (live, editable by anyone)                                   */
/* ------------------------------------------------------------------ */

export function subscribeChores(cb: (chores: Chore[]) => void) {
  // NOTE: we deliberately do NOT use Firestore orderBy("order") here. A query
  // ordered by a field silently excludes documents that lack that field, so a
  // single chore missing `order` would make the whole list look empty. Read the
  // whole collection and sort client-side instead — resilient to missing/odd
  // `order` values (those fall back to the end, tie-broken by title).
  return onSnapshot(
    collection(db, "chores"),
    (snap) => {
      const chores = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Chore, "id">),
      }));
      chores.sort((a, b) => {
        const ao = typeof a.order === "number" ? a.order : Number.MAX_SAFE_INTEGER;
        const bo = typeof b.order === "number" ? b.order : Number.MAX_SAFE_INTEGER;
        return ao !== bo ? ao - bo : a.title.localeCompare(b.title);
      });
      cb(chores);
    },
    (err) => console.error("chores listener error:", err),
  );
}

/** Populate the chores collection from defaults the first time it's empty. */
export async function seedChoresIfEmpty(): Promise<void> {
  const snap = await getDocs(query(collection(db, "chores"), limit(1)));
  if (!snap.empty) return;
  const batch = writeBatch(db);
  DEFAULT_CHORES.forEach((c, i) => {
    const ref = doc(collection(db, "chores"));
    batch.set(ref, { title: c.title, note: c.note ?? "", order: i });
  });
  await batch.commit();
}

export async function addChore(title: string, note: string, order: number) {
  await addDoc(collection(db, "chores"), {
    title: title.trim(),
    note: note.trim(),
    order,
  });
}

export async function updateChore(
  id: string,
  fields: Partial<Pick<Chore, "title" | "note" | "order">>,
) {
  await updateDoc(doc(db, "chores", id), fields);
}

export async function deleteChore(id: string) {
  await deleteDoc(doc(db, "chores", id));
}

/** Persist a new ordering (e.g. after a move up/down). */
export async function reorderChores(ordered: Chore[]) {
  const batch = writeBatch(db);
  ordered.forEach((c, i) => {
    if (c.order !== i) batch.update(doc(db, "chores", c.id), { order: i });
  });
  await batch.commit();
}

/* ------------------------------------------------------------------ */
/* Turn state                                                          */
/* ------------------------------------------------------------------ */

export function subscribeTurn(cb: (turn: TurnState | null) => void) {
  return onSnapshot(
    TURN_DOC,
    (snap) => {
      cb(snap.exists() ? (snap.data() as TurnState) : null);
    },
    (err) => console.error("turn listener error:", err),
  );
}

/**
 * Recreate the turn document if it's missing (e.g. it was deleted). Points the
 * turn at the first person in the rotation and starts a fresh turn count.
 * Idempotent — does nothing if the doc already exists.
 */
export async function ensureTurnExists(profiles: Profile[]): Promise<void> {
  if (profiles.length === 0) return;
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(TURN_DOC);
    if (snap.exists()) return;
    tx.set(TURN_DOC, {
      currentProfileId: profiles[0].id,
      checked: {},
      turnNumber: 1,
    });
  });
}

/** Tick / untick a single chore for the current turn. */
export async function toggleChore(choreId: string, done: boolean) {
  await setDoc(TURN_DOC, { checked: { [choreId]: done } }, { merge: true });
}

/**
 * Finish the current person's turn: snapshot the chore state into history and
 * advance the turn to the next person in the rotation (wrapping around).
 * Runs in a transaction so two devices can't double-advance.
 */
export async function completeTurn(profiles: Profile[], chores: Chore[]) {
  if (profiles.length === 0) throw new Error("No profiles yet");
  await runTransaction(db, async (tx) => {
    const turnSnap = await tx.get(TURN_DOC);
    if (!turnSnap.exists()) throw new Error("No active turn");
    const turn = turnSnap.data() as TurnState;

    const idx = profiles.findIndex((p) => p.id === turn.currentProfileId);
    const current = idx >= 0 ? profiles[idx] : profiles[0];
    const next = profiles[(Math.max(idx, 0) + 1) % profiles.length];

    const histRef = doc(collection(db, "history"));
    tx.set(histRef, {
      profileId: current.id,
      profileName: current.name,
      turnNumber: turn.turnNumber ?? 1,
      completedAt: serverTimestamp(),
      chores: chores.map((c) => ({
        id: c.id,
        title: c.title,
        done: !!turn.checked?.[c.id],
      })),
    });

    tx.set(
      TURN_DOC,
      {
        currentProfileId: next.id,
        checked: {},
        turnNumber: (turn.turnNumber ?? 1) + 1,
      },
      { merge: false },
    );
  });
}

/* ------------------------------------------------------------------ */
/* History                                                             */
/* ------------------------------------------------------------------ */

export async function deleteHistoryEntry(id: string) {
  await deleteDoc(doc(db, "history", id));
}

export function subscribeHistory(cb: (entries: HistoryEntry[]) => void) {
  const q = query(
    collection(db, "history"),
    orderBy("completedAt", "desc"),
    limit(200),
  );
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HistoryEntry, "id">) })));
    },
    (err) => console.error("history listener error:", err),
  );
}
