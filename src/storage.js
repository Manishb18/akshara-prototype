const DATABASE = 'akshara-local-vault';
const STORE = 'private-data';
const KEY_ID = 'encryption-key';
const SESSION_ID = 'sessions';

function openVault() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readValue(key) {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function writeValue(key, value) {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite');
    transaction.objectStore(STORE).put(value, key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

async function getEncryptionKey() {
  let key = await readValue(KEY_ID);
  if (!key) {
    key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await writeValue(KEY_ID, key);
  }
  return key;
}

export async function loadSessions() {
  const record = await readValue(SESSION_ID);
  if (!record) return [];
  const key = await getEncryptionKey();
  const cleartext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: record.iv }, key, record.data);
  return JSON.parse(new TextDecoder().decode(cleartext));
}

export async function saveSessions(sessions) {
  const key = await getEncryptionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cleartext = new TextEncoder().encode(JSON.stringify(sessions));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, cleartext);
  await writeValue(SESSION_ID, { iv, data });
}

export async function deleteEverything() {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, 'readwrite');
    transaction.objectStore(STORE).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}
