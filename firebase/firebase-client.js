// Modul asas Fasa 2: Google Authentication + Firestore.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, collection, doc, getDocs, setDoc, deleteDoc, getDoc,
  serverTimestamp, query, orderBy
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
const provider = new GoogleAuthProvider();

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, provider);
  return result.user;
}
export function signOutUser() { return signOut(auth); }
export function watchAuth(callback) { return onAuthStateChanged(auth, callback); }

export async function getMyAccess(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? snap.data() : null;
}

export async function ensurePendingProfile(user) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: user.uid, email: user.email || "", displayName: user.displayName || "",
      photoURL: user.photoURL || "", role: "teacher", status: "pending",
      createdAt: serverTimestamp()
    });
  }
  return getMyAccess(user.uid);
}

export async function getRecords(group) {
  const snap = await getDocs(collection(db, "schoolData", "main", group));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
export async function saveRecord(group, record) {
  const { id, ...payload } = record;
  await setDoc(doc(db, "schoolData", "main", group, id), {
    ...payload, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.uid
  }, { merge: true });
}
export async function deleteRecord(group, id) {
  await deleteDoc(doc(db, "schoolData", "main", group, id));
}
export async function getApprovedUsers() {
  const snap = await getDocs(query(collection(db, "users"), orderBy("createdAt", "desc")));
  return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
}
export async function setUserApproval(uid, approved, role = "teacher") {
  await setDoc(doc(db, "users", uid), {
    status: approved ? "approved" : "rejected",
    role, reviewedAt: serverTimestamp(), reviewedBy: auth.currentUser.uid
  }, { merge: true });
}
