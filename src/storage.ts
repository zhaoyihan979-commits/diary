export type TextBlock = { id: string; type: "text"; text: string };
export type ImageBlock = {
  id: string;
  type: "image";
  file: Blob;
  name: string;
};
export type Block = TextBlock | ImageBlock;
export type Entry = {
  soundtrack?: { tapeId: string; name: string; color: string };
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  blocks: Block[];
};
export const textBlock = (text = ""): TextBlock => ({
  id: crypto.randomUUID(),
  type: "text",
  text,
});
export const newEntry = (): Entry => ({
  id: crypto.randomUUID(),
  title: "",
  createdAt: Date.now(),
  updatedAt: Date.now(),
  blocks: [textBlock()],
});
let database: Promise<IDBDatabase> | undefined;
function db() {
  if (!database)
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open("cassette-and-diary", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("entries", { keyPath: "id" });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () =>
        reject(new Error("请关闭其他打开此网站的旧标签页，然后刷新。"));
    });
  return database;
}
export async function readEntries(): Promise<Entry[]> {
  const database = await db();
  return new Promise((resolve, reject) => {
    const request = database
      .transaction("entries")
      .objectStore("entries")
      .getAll();
    request.onsuccess = () => resolve(request.result as Entry[]);
    request.onerror = () => reject(request.error);
  });
}
async function writeEntry(entry: Entry) {
  const database = await db();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction("entries", "readwrite");
    transaction.objectStore("entries").put(entry);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () =>
      reject(transaction.error || new Error("保存中断"));
  });
}

const writes = new Map<string, Promise<void>>();
const deleting = new Set<string>();

export function saveEntry(entry: Entry): Promise<void> {
  const previous = writes.get(entry.id) || Promise.resolve();
  const operation = previous
    .catch(() => {})
    .then(() => {
      if (deleting.has(entry.id))
        throw new DOMException("日记正在删除", "AbortError");
      return writeEntry(entry);
    });
  writes.set(entry.id, operation);
  const cleanup = () => {
    if (writes.get(entry.id) === operation) writes.delete(entry.id);
  };
  void operation.then(cleanup, cleanup);
  return operation;
}

export async function deleteEntry(id: string): Promise<void> {
  // Block queued saves immediately, then let every already-started write finish.
  // The delete transaction is always last for this ID.
  deleting.add(id);
  try {
    await writes.get(id)?.catch(() => {});
    const database = await db();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("entries", "readwrite");
      transaction.objectStore("entries").delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () =>
        reject(transaction.error || new Error("删除中断"));
    });
  } catch (error) {
    deleting.delete(id);
    throw error;
  }
}

export function entryLabel(entry: Entry): string {
  if (entry.title.trim()) return entry.title.trim();
  const body = entry.blocks
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
  const sentence = body.split(/[。！？!?.\n]/)[0].trim();
  return sentence || "无题日记";
}
