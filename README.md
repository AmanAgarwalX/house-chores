# 🧹 House Chores

A shared, installable (PWA) house-chores rota that replaces a whiteboard. Pick a
profile (name only — no login), tick off your chores when it's your turn, hit
**All done** to pass the turn to the next person, and everyone can browse the
history. The chore list is editable in-app by either housemate.

**Stack:** React + Vite + TypeScript (Bun) · Firebase Firestore · Firebase Hosting · PWA.

---

## 1. Install

```bash
bun install
bun run icons   # generates the PWA icons into public/
```

## 2. Create a Firebase project

1. Go to the [Firebase console](https://console.firebase.google.com/) → **Add project**.
2. In the project, open **Build → Firestore Database → Create database**
   (Production mode is fine — this app ships its own rules in `firestore.rules`).
3. Add a **Web app** (`</>` icon in Project settings) and copy the config object.

## 3. Add your config

Either create a `.env` file (recommended):

```bash
cp .env.example .env
# then paste your values into .env
```

…or paste the values directly into the fallbacks in `src/firebase.ts`.

## 4. Run locally

```bash
bun run dev
```

Open the printed URL. Create a profile, tick chores, hit **All done**. Open a
second browser/incognito window to play the other housemate — changes sync live.

## 5. Deploy

Install the Firebase CLI if you haven't, and log in:

```bash
npm i -g firebase-tools   # or: bun add -g firebase-tools
firebase login
firebase use --add        # pick your project, alias it "default"
```

Then build and deploy hosting **and** the Firestore rules:

```bash
bun run deploy            # = bun run build && firebase deploy
```

`firebase deploy` publishes `dist/` to Hosting and pushes `firestore.rules`.

---

## Configuration knobs (`src/config.ts`)

- `MAX_PARTICIPANTS` — number of people in the rotation (default **2**, matching
  the whiteboard). Bump it to open up more profile slots.
- `DEFAULT_CHORES` — the seed chore list. Only used to populate Firestore the
  **first** time the `chores` collection is empty; after that the live list is
  edited in-app (**Edit chores**) and stored in Firestore.

## Data model (Firestore)

| Collection / doc | Shape |
| --- | --- |
| `profiles/{id}` | `{ name, order, createdAt }` — `order` defines rotation order |
| `chores/{id}` | `{ title, note, order }` — editable by anyone |
| `meta/turn` | `{ currentProfileId, checked: {choreId: bool}, turnNumber }` |
| `history/{id}` | `{ profileId, profileName, turnNumber, completedAt, chores[] }` |

## A note on security

There's **no auth** by design (per the spec). `firestore.rules` allows open
read/write to just the `profiles`, `chores`, and `meta` collections and denies
everything else. If you later want to lock it down, add Firebase Auth and gate
the writes on `request.auth != null` in `firestore.rules`.
