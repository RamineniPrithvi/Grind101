// Connects the tracker to Firebase. It exposes the same small `window.claude` API the page was written
// against (use("db"), use("user"), use("sample")), so the app code stays the same.
import { Capacitor } from "@capacitor/core";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import { LocalNotifications } from "@capacitor/local-notifications";
import { initializeApp } from "firebase/app";
import { getAuth, initializeAuth, indexedDBLocalPersistence, GoogleAuthProvider, signInWithPopup, signInWithCredential, onAuthStateChanged, signOut } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, doc, collection, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, query, limit as fsLimit } from "firebase/firestore";
import { firebaseConfig } from "./firebase-config.js";

const native = Capacitor.isNativePlatform();

/* ---------- Firestore adapter ---------- */
function wrapErr(e) {
  const c = String(e && e.code || "");
  return { code: /resource-exhausted/.test(c) ? "quota_exceeded" : /unavailable/.test(c) ? "unavailable" : "invalid_argument", message: String(e && e.message || "") };
}
function wrapSnap(s) {
  return { id: s.id, exists: s.exists(), data: () => s.data(), metadata: s.metadata };
}
function wrapQuery(q) {
  const api = {
    limit: (n) => wrapQuery(query(q, fsLimit(n))),
    onSnapshot: (next, error) => onSnapshot(q, (s) => next({ docs: s.docs.map(wrapSnap), size: s.size, empty: s.empty }), (e) => error && error(wrapErr(e)))
  };
  return api;
}
function wrapCol(ref) {
  const api = wrapQuery(ref);
  api.path = ref.path;
  api.doc = (id) => wrapDoc(id ? doc(ref, id) : doc(ref));
  return api;
}
function wrapDoc(ref) {
  return {
    id: ref.id,
    path: ref.path,
    get: async () => wrapSnap(await getDoc(ref)),
    set: (data) => setDoc(ref, data),
    update: (data) => updateDoc(ref, data),
    delete: () => deleteDoc(ref),
    onSnapshot: (next, error) => onSnapshot(ref, (s) => next(wrapSnap(s)), (e) => error && error(wrapErr(e))),
    collection: (p) => wrapCol(collection(ref, p))
  };
}

/* ---------- public ---------- */
export async function initBackend() {
  if (!firebaseConfig.apiKey || /REPLACE_ME/.test(firebaseConfig.apiKey)) {
    throw new Error("This build isn't connected to Firebase yet. Follow the setup guide, step 'Connect the app to Firebase'.");
  }
  const app = initializeApp(firebaseConfig);
  const auth = native ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app);
  const firestore = initializeFirestore(app, { localCache: persistentLocalCache() });

  const user = await new Promise((resolve) => {
    const off = onAuthStateChanged(auth, (u) => { off(); resolve(u); });
  });

  const current = () => auth.currentUser;
  const db = { doc: (p) => wrapDoc(doc(firestore, p)), collection: (p) => wrapCol(collection(firestore, p)) };
  const userApi = {
    id: async () => (current() ? current().uid : null),
    me: async () => ({ id: current() ? current().uid : null, name: (current() && current().displayName) || "", email: (current() && current().email) || null, isOwner: false, canEdit: false }),
    isOwner: async () => false, canEdit: async () => false, can: async () => true
  };

  window.claude = {
    use: async (name) => {
      if (!current()) return null;
      if (name === "db") return db;
      if (name === "user") return userApi;
      return null;
    }
  };
  const notify = native ? {
    // Ask for permission to show notifications. Resolves true if allowed.
    async enable() {
      let p = await LocalNotifications.checkPermissions();
      if (p.display !== "granted") p = await LocalNotifications.requestPermissions();
      return p.display === "granted";
    },
    // Replace all scheduled reminders with this list: [{id, at (ms), title, body}]
    async schedule(list) {
      const p = await LocalNotifications.checkPermissions();
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications });
      if (!list.length || p.display !== "granted") return;
      try { await LocalNotifications.createChannel({ id: "daily", name: "Daily reminder", description: "Your daily content task", importance: 4, visibility: 1 }); } catch (e) { /* older Android */ }
      await LocalNotifications.schedule({
        notifications: list.map((x) => ({ id: x.id, title: x.title, body: x.body, channelId: "daily", smallIcon: "ic_stat_log", iconColor: "#FF5A1F", schedule: { at: new Date(x.at), allowWhileIdle: true } }))
      });
    }
  } : null;
  window.GRIND = { notify, signOut: async () => { try { if (native) await FirebaseAuthentication.signOut(); } catch (e) { /* ignore */ } await signOut(auth); location.reload(); } };

  async function signIn() {
    if (native) {
      const res = await FirebaseAuthentication.signInWithGoogle();
      const idToken = res.credential && res.credential.idToken;
      if (!idToken) throw new Error("No Google token returned.");
      await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    } else {
      await signInWithPopup(auth, new GoogleAuthProvider());
    }
  }
  return { user, signIn };
}
