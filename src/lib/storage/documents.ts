import type { LocalDocument } from "../pdf/types";

const DATABASE = "explorepdf-local";
const VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) {
      reject(new Error("Local storage is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DATABASE, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("documents", { keyPath: "id" });
      db.createObjectStore("files");
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Close other ExplorePDF tabs and try again."));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function transaction<T>(
  mode: IDBTransactionMode,
  operation: (tx: IDBTransaction) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["documents", "files"], mode);
    let result: T;
    try {
      const request = operation(tx);
      request.onsuccess = () => { result = request.result; };
    } catch (error) {
      tx.abort();
      db.close();
      reject(error);
      return;
    }
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error("Local storage transaction failed."));
    };
  });
}

export async function listDocuments(): Promise<LocalDocument[]> {
  const documents = await transaction<LocalDocument[]>("readonly", (tx) => tx.objectStore("documents").getAll());
  return documents.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveDocument(document: LocalDocument, file: File): Promise<void> {
  await transaction<IDBValidKey>("readwrite", (tx) => {
    tx.objectStore("files").put(file, document.id);
    return tx.objectStore("documents").put(document);
  });
}

export async function deleteDocument(id: string): Promise<void> {
  await transaction<undefined>("readwrite", (tx) => {
    tx.objectStore("files").delete(id);
    return tx.objectStore("documents").delete(id);
  });
}
