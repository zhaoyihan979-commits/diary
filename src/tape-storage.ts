export type CustomTape = {
  id: string;
  name: string;
  color: string;
  file: Blob;
  fileName: string;
  createdAt: number;
};

export type TapeSource = {
  id: string;
  name: string;
  color: string;
  audio?: string;
  file?: Blob;
};

// A separate database lets existing diary tabs stay open while music is added.
let database: Promise<IDBDatabase> | undefined;
function db() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("cassette-and-diary-music", 1);
      request.onupgradeneeded = () =>
        request.result.createObjectStore("tapes", { keyPath: "id" });
      request.onsuccess = () => {
        const connection = request.result;
        connection.onversionchange = () => {
          connection.close();
          database = undefined;
        };
        resolve(connection);
      };
      request.onerror = () => {
        database = undefined;
        reject(request.error);
      };
    });
  }
  return database;
}

export async function readTapes(): Promise<CustomTape[]> {
  const connection = await db();
  return new Promise((resolve, reject) => {
    const request = connection
      .transaction("tapes")
      .objectStore("tapes")
      .getAll();
    request.onsuccess = () =>
      resolve(
        (request.result as CustomTape[]).sort(
          (a, b) => b.createdAt - a.createdAt,
        ),
      );
    request.onerror = () => reject(request.error);
  });
}

async function writeTape(value: CustomTape | string) {
  const connection = await db();
  await new Promise<void>((resolve, reject) => {
    const transaction = connection.transaction("tapes", "readwrite");
    const store = transaction.objectStore("tapes");
    if (typeof value === "string") store.delete(value);
    else store.put(value);
    transaction.oncomplete = () => resolve();
    transaction.onabort = () =>
      reject(transaction.error || new DOMException("写入已中断", "AbortError"));
    transaction.onerror = () => reject(transaction.error);
  });
}
export const saveTape = (tape: CustomTape) => writeTape(tape);
export const deleteTape = (id: string) => writeTape(id);

export function musicStorageError(error: unknown): string {
  const name =
    error instanceof DOMException || error instanceof Error ? error.name : "";
  if (name === "QuotaExceededError")
    return "浏览器存储空间不足。请删除不需要的自制磁带，或选择更小的音频后重试。此次修改尚未保存。";
  if (name === "SecurityError" || name === "InvalidStateError")
    return "浏览器禁止访问本地存储。请允许此网站使用存储后重试。";
  if (name === "AbortError")
    return "本地存储写入被中断，此次修改尚未保存。请重试。";
  return "无法写入浏览器存储，此次修改尚未保存。请检查浏览器的存储权限后重试。";
}

export function validateAudio(file: File): Promise<void> {
  if (!file.size)
    return Promise.reject(
      new Error("所选文件是空文件，请选择有音频内容的文件。"),
    );
  return new Promise((resolve, reject) => {
    const probe = document.createElement("audio");
    const url = URL.createObjectURL(file);
    const cleanup = () => {
      window.clearTimeout(timer);
      probe.oncanplay = null;
      probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
      URL.revokeObjectURL(url);
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(
        new Error("音频读取超时。请检查文件是否完整，或换一个较小的文件重试。"),
      );
    }, 20000);
    probe.oncanplay = () => {
      cleanup();
      resolve();
    };
    probe.onerror = () => {
      const message =
        probe.error?.code === MediaError.MEDIA_ERR_DECODE
          ? "音频解码失败，文件可能已损坏。请选择可以正常播放的音频。"
          : "当前浏览器无法播放此文件。请选择浏览器支持的 MP3、WAV、M4A、OGG 等音频，或检查文件是否损坏。";
      cleanup();
      reject(new Error(message));
    };
    probe.preload = "auto";
    probe.src = url;
    probe.load();
  });
}
