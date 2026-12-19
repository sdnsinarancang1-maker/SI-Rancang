import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { 
  getFirestore, 
  initializeFirestore,
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  getDocFromServer,
  writeBatch 
} from "firebase/firestore";
import firebaseConfigData from "../../firebase-applet-config.json";
import { 
  Siswa, 
  Tabungan,
  Mapel, 
  Jadwal, 
  LogAbsensi, 
  DataNilai, 
  JurnalAgenda, 
  SiswaBimbingan, 
  BimbinganWali, 
  Pengaturan 
} from "../types";

// Firebase Configuration dynamically resolved from Environment Variables
const firebaseConfig = {
  apiKey: import.meta.env.VITE_PENGATURAN_FIREBASE_API_KEY || import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfigData.apiKey,
  authDomain: import.meta.env.VITE_PENGATURAN_FIREBASE_AUTH_DOMAIN || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigData.authDomain,
  projectId: import.meta.env.VITE_PENGATURAN_FIREBASE_PROJECT_ID || import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfigData.projectId,
  storageBucket: import.meta.env.VITE_PENGATURAN_FIREBASE_STORAGE_BUCKET || import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigData.storageBucket,
  messagingSenderId: import.meta.env.VITE_PENGATURAN_FIREBASE_MESSAGING_SENDER_ID || import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigData.messagingSenderId,
  appId: import.meta.env.VITE_PENGATURAN_FIREBASE_APP_ID || import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfigData.appId
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Use explicit firestoreDatabaseId from configuration
const dbId = import.meta.env.VITE_FIREBASE_DATABASE_ID || firebaseConfigData.firestoreDatabaseId || "(default)";

let firestoreInstance;
try {
  firestoreInstance = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true
  }, dbId);
} catch {
  firestoreInstance = getFirestore(app, dbId);
}

export const firestore = firestoreInstance;
export const db = firestore; // Alias required by Firebase Skill standard

// Global Quota & Connection state tracker
export let isFirestoreQuotaExceeded = false;
const quotaListeners: Array<(isExceeded: boolean) => void> = [];

export function subscribeQuotaState(listener: (isExceeded: boolean) => void) {
  quotaListeners.push(listener);
  listener(isFirestoreQuotaExceeded);
  return () => {
    const idx = quotaListeners.indexOf(listener);
    if (idx !== -1) quotaListeners.splice(idx, 1);
  };
}

function notifyQuotaExceeded() {
  if (!isFirestoreQuotaExceeded) {
    isFirestoreQuotaExceeded = true;
    quotaListeners.forEach((l) => l(true));
  }
}

// Validate Connection to Firestore on startup quietly
export async function testConnection() {
  try {
    await getDocFromServer(doc(firestore, "test", "connection"));
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message.includes("Quota exceeded") ||
        error.message.includes("RESOURCE_EXHAUSTED") ||
        error.message.includes("Free daily read units per project")
      ) {
        notifyQuotaExceeded();
      }
    }
  }
}

// Run initial connection validation test
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  if (
    errMsg.includes("Quota exceeded") ||
    errMsg.includes("RESOURCE_EXHAUSTED") ||
    errMsg.includes("Free daily read units per project")
  ) {
    notifyQuotaExceeded();
  }

  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  return errInfo;
}

// Authorized check for environment
export function checkDatabaseAuthorization(): { authorized: boolean; reason?: string } {
  return { authorized: true };
}

export function checkPengaturanDatabaseAuthorization(): { authorized: boolean; reason?: string } {
  return { authorized: true };
}

// Collections references
export const COLLECTIONS = {
  SISWA: "data_siswa",
  TABUNGAN: "tabungan",
  TABUNGAN_GURU: "tabungan_guru",
  KAS_SEKOLAH: "kas_sekolah",
  INFAQ: "infaq",
  MAPEL: "mapel",
  JADWAL: "jadwal",
  LOG_ABSENSI: "log_absensi",
  DATA_NILAI: "data_nilai",
  JURNAL_AGENDA: "jurnal_agenda",
  SISWA_BIMBINGAN: "siswa_bimbingan",
  BIMBINGAN_WALI: "bimbingan_wali",
  PENGATURAN: "pengaturan",
  USERS: "users",
  PENGATURAN_KELAS: "pengaturan_kelas",
  KRITIK_SARAN: "kritik_saran",
  DATA_GURU: "data_guru",
  LOG_ABSENSI_GURU: "log_absensi_guru",
  DAFTAR_1: "daftar_1",
  DENAH_TEMPAT_DUDUK: "denah_tempat_duduk"
};

// Local storage cache helper
function getLocalCache<T>(collectionName: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`edadmin_cache_${collectionName}`);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore JSON error
  }
  return [];
}

function setLocalCache<T>(collectionName: string, data: T[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`edadmin_cache_${collectionName}`, JSON.stringify(data));
  } catch {
    // Ignore storage quota error
  }
}

// Generic Realtime Subscription with offline cache resilience & quota recovery
export function subscribeCollection<T extends { id?: string }>(
  collectionName: string, 
  callback: (data: T[]) => void
) {
  // Immediately provide cached data for instantaneous UI rendering
  const cachedItems = getLocalCache<T>(collectionName);
  if (cachedItems.length > 0) {
    callback(cachedItems);
  }

  const colRef = collection(firestore, collectionName);
  return onSnapshot(
    colRef, 
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as unknown as T);
      });
      setLocalCache(collectionName, items);
      callback(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, collectionName);
      // Fallback to local cache so user never sees empty screen
      const fallback = getLocalCache<T>(collectionName);
      callback(fallback);
    }
  );
}

// Sanitize Firestore Document ID so slashes '/' (e.g., "PAS / UAS") never break document paths
export function sanitizeFirestoreDocId(rawId: string): string {
  return String(rawId || "")
    .trim()
    .replace(/\//g, "-")
    .replace(/\\/g, "-")
    .replace(/^\.+|\.+$/g, "")
    .replace(/\s+/g, " ") || `doc_${Date.now()}`;
}

// Recursively remove undefined fields because Firestore rejects `undefined` values
export function sanitizeForFirestore<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof value === "object") {
    const cleaned: Record<string, any> = {};
    Object.entries(value as Record<string, any>).forEach(([k, v]) => {
      if (v !== undefined) {
        cleaned[k] = sanitizeForFirestore(v);
      }
    });
    return cleaned as T;
  }
  return value;
}

// Single Document Save/Update with local cache optimistic update
export async function saveDocument(collectionName: string, id: string, data: Record<string, any>) {
  const safeId = sanitizeFirestoreDocId(id);
  const now = Date.now();
  const payload = sanitizeForFirestore({ ...data, id: safeId, updatedAt: now });

  // Update local cache optimistically
  const current = getLocalCache<any>(collectionName);
  const existingIdx = current.findIndex((item: any) => item.id === safeId);
  if (existingIdx >= 0) {
    current[existingIdx] = { ...current[existingIdx], ...payload };
  } else {
    current.push(payload);
  }
  setLocalCache(collectionName, current);

  try {
    const docRef = doc(firestore, collectionName, safeId);
    await setDoc(docRef, payload, { merge: true });
  } catch (err: any) {
    const info = handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${safeId}`);
    throw new Error(`Gagal sinkron ke Firebase (${collectionName}): ${info.error}`);
  }
}

// Single Document Delete with local cache optimistic update
export async function deleteDocument(collectionName: string, id: string) {
  // Update local cache optimistically
  const current = getLocalCache<any>(collectionName);
  const filtered = current.filter((item: any) => item.id !== id);
  setLocalCache(collectionName, filtered);

  try {
    const docRef = doc(firestore, collectionName, id);
    await deleteDoc(docRef);
  } catch (err: any) {
    const info = handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
    throw new Error(`Gagal menghapus data di Firebase (${collectionName}): ${info.error}`);
  }
}

// Batch Delete Documents (used to clean duplicate/legacy doc IDs)
export async function batchDeleteDocuments(collectionName: string, ids: string[]) {
  const validIds = Array.from(new Set(ids.filter((id) => Boolean(id) && !id.includes("/"))));
  if (validIds.length === 0) return;

  const idSet = new Set(validIds);
  const current = getLocalCache<any>(collectionName);
  setLocalCache(collectionName, current.filter((item: any) => !idSet.has(item.id)));

  try {
    for (let i = 0; i < validIds.length; i += 400) {
      const batch = writeBatch(firestore);
      validIds.slice(i, i + 400).forEach((docId) => {
        batch.delete(doc(firestore, collectionName, docId));
      });
      await batch.commit();
    }
  } catch (err: any) {
    const info = handleFirestoreError(err, OperationType.DELETE, collectionName);
    throw new Error(`Gagal membersihkan duplikat di Firebase (${collectionName}): ${info.error}`);
  }
}

// Batch Save Documents with chunking, sanitization, and local cache optimistic update
export async function batchSaveDocuments(collectionName: string, items: Array<{ id: string; [key: string]: any }>) {
  if (!items || items.length === 0) return;

  const now = Date.now();
  const sanitizedItems = items.map((item) => {
    const safeId = sanitizeFirestoreDocId(item.id);
    return sanitizeForFirestore({ ...item, id: safeId, updatedAt: now });
  });

  // Update local cache optimistically
  const current = getLocalCache<any>(collectionName);
  const map = new Map<string, any>();
  current.forEach((item: any) => map.set(item.id, item));
  sanitizedItems.forEach((item) => map.set(item.id, item));
  setLocalCache(collectionName, Array.from(map.values()));

  try {
    for (let i = 0; i < sanitizedItems.length; i += 400) {
      const batch = writeBatch(firestore);
      sanitizedItems.slice(i, i + 400).forEach((item) => {
        const docRef = doc(firestore, collectionName, item.id);
        batch.set(docRef, item, { merge: true });
      });
      await batch.commit();
    }
  } catch (err: any) {
    const info = handleFirestoreError(err, OperationType.WRITE, collectionName);
    throw new Error(`Gagal sinkron batch ke Firebase (${collectionName}): ${info.error}`);
  }
}

// Pengaturan special helper (Doc ID: "config") with optimistic cache
export async function savePengaturan(config: Partial<Pengaturan>) {
  if (typeof window !== "undefined") {
    try {
      const existing = localStorage.getItem("edadmin_pengaturan_isolated");
      const merged = existing ? { ...JSON.parse(existing), ...config, updatedAt: Date.now() } : { ...config, updatedAt: Date.now() };
      localStorage.setItem("edadmin_pengaturan_isolated", JSON.stringify(merged));
    } catch {
      localStorage.setItem("edadmin_pengaturan_isolated", JSON.stringify(config));
    }
  }

  try {
    const docRef = doc(firestore, COLLECTIONS.PENGATURAN, "config");
    await setDoc(docRef, { ...config, updatedAt: Date.now() }, { merge: true });
  } catch (err: any) {
    handleFirestoreError(err, OperationType.WRITE, `${COLLECTIONS.PENGATURAN}/config`);
  }
}

export function subscribePengaturan(callback: (config: Pengaturan) => void) {
  if (typeof window !== "undefined") {
    const cached = localStorage.getItem("edadmin_pengaturan_isolated");
    if (cached) {
      try {
        callback(JSON.parse(cached));
      } catch (e) {
        // Ignore
      }
    }
  }

  const docRef = doc(firestore, COLLECTIONS.PENGATURAN, "config");
  return onSnapshot(
    docRef, 
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as Pengaturan;
        callback(data);
        if (typeof window !== "undefined") {
          localStorage.setItem("edadmin_pengaturan_isolated", JSON.stringify(data));
        }
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, `${COLLECTIONS.PENGATURAN}/config`);
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem("edadmin_pengaturan_isolated");
        if (cached) {
          try {
            callback(JSON.parse(cached));
          } catch {
            // Ignore
          }
        }
      }
    }
  );
}

// Clear / Wipe All Collections in Database (Except Configuration)
export async function clearAllDatabaseCollections() {
  localStorage.setItem("edadmin_database_cleared", "true");

  const collectionsToClear = [
    COLLECTIONS.SISWA,
    COLLECTIONS.TABUNGAN,
    COLLECTIONS.TABUNGAN_GURU,
    COLLECTIONS.KAS_SEKOLAH,
    COLLECTIONS.INFAQ,
    COLLECTIONS.MAPEL,
    COLLECTIONS.JADWAL,
    COLLECTIONS.LOG_ABSENSI,
    COLLECTIONS.DATA_NILAI,
    COLLECTIONS.JURNAL_AGENDA,
    COLLECTIONS.SISWA_BIMBINGAN,
    COLLECTIONS.BIMBINGAN_WALI,
    COLLECTIONS.PENGATURAN_KELAS,
    COLLECTIONS.KRITIK_SARAN,
    COLLECTIONS.DENAH_TEMPAT_DUDUK
  ];

  // Clear local storage caches
  collectionsToClear.forEach((colName) => {
    localStorage.removeItem(`edadmin_cache_${colName}`);
  });

  try {
    const configDocRef = doc(firestore, COLLECTIONS.PENGATURAN, "config");
    await setDoc(configDocRef, { isDatabaseCleared: true, updatedAt: Date.now() }, { merge: true });
  } catch (err) {
    console.warn("Could not set isDatabaseCleared flag in pengaturan collection:", err);
  }

  const errors: string[] = [];

  for (const colName of collectionsToClear) {
    try {
      const colRef = collection(firestore, colName);
      const snapshot = await getDocs(colRef);
      if (!snapshot.empty) {
        const docs = snapshot.docs;
        for (let i = 0; i < docs.length; i += 400) {
          const batch = writeBatch(firestore);
          const chunk = docs.slice(i, i + 400);
          chunk.forEach((docSnap) => {
            batch.delete(docSnap.ref);
          });
          await batch.commit();
        }
      }
    } catch (err: any) {
      errors.push(`${colName}: ${err?.message || err}`);
    }
  }

  if (errors.length > 0) {
    console.warn(`Sebagian koleksi online gagal dihapus (mungkin kendala kuota), cache lokal telah dibersihkan: ${errors.join(", ")}`);
  }
}
