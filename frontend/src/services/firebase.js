import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Use this flag to switch between real and mock data for the prototype
export const USE_MOCK_DATA = true;

let auth;
let db;

try {
  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "placeholder",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "wool-project.firebaseapp.com",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "wool-project",
  };
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.warn("[Firebase] Init skipped (placeholder keys or USE_MOCK_DATA mode):", e.message);
  // Create stub objects so nothing referencing `auth` or `db` crashes
  auth = { currentUser: null, onAuthStateChanged: (fn) => { fn(null); return () => { }; } };
  db = null;
}

export { auth, db };


