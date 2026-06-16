import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// ┌──────────────────────────────────────────────────────────────────────┐
// │  FIREBASE WEB CONFIG                                                    │
// │                                                                        │
// │  Two ways to set this (pick one):                                      │
// │   1. Create a `.env` file (see `.env.example`) with the VITE_FIREBASE_*│
// │      values — recommended, keeps it out of source.                     │
// │   2. Or just paste the values straight into the fallbacks below,       │
// │      replacing each "REPLACE_ME".                                      │
// │                                                                        │
// │  Find these in: Firebase console → Project settings (gear icon) →      │
// │  General → "Your apps" → Web app → SDK setup and configuration.        │
// │                                                                        │
// │  Note: the Firebase web config is NOT a secret — it ships to every     │
// │  browser. Committing it is fine.                                       │
// └──────────────────────────────────────────────────────────────────────┘
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? "REPLACE_ME",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "REPLACE_ME",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "REPLACE_ME",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "REPLACE_ME",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "REPLACE_ME",
  appId: import.meta.env.VITE_FIREBASE_APP_ID ?? "REPLACE_ME",
};

// True once real values are in place — the UI shows a setup notice otherwise.
export const isConfigured =
  !!firebaseConfig.projectId && firebaseConfig.projectId !== "REPLACE_ME";

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
