import { useEffect, useRef, useState } from "react";
import {
  type Entry,
  type Block,
  newEntry,
  textBlock,
  readEntries,
  saveEntry,
  deleteEntry,
} from "./storage";

function hasContent(entry: Entry) {
  return Boolean(
    entry.soundtrack ||
    entry.title.trim() ||
    entry.blocks.some((block) => block.type === "image" || block.text.trim()),
  );
}

export default function useJournal() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const entriesRef = useRef<Entry[]>([]);
  const [selected, setSelected] = useState("");
  const selectedRef = useRef("");
  const [draft, setDraft] = useState(newEntry);
  const draftRef = useRef(draft);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [states, setStates] = useState<Record<string, string>>({});
  const dirty = useRef(new Map<string, Entry>());
  const versions = useRef(new Map<string, number>());
  const removed = useRef(new Set<string>());
  const deletingRef = useRef(new Set<string>());
  const [deletingId, setDeletingId] = useState("");
  const [notice, setNotice] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [imageError, setImageError] = useState("");
  const noticeTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    void readEntries()
      .then((items) => {
        items.sort((a, b) => b.createdAt - a.createdAt);
        entriesRef.current = items;
        setEntries(items);
        setReady(true);
      })
      .catch(() => setLoadError("无法读取日记，请检查浏览器存储权限后刷新。"));
    return () => window.clearTimeout(noticeTimer.current);
  }, []);

  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => {
      if (dirty.current.size || deletingRef.current.size) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, []);

  const current = entries.find((entry) => entry.id === selected) || draft;
  const persisted = entries.some((entry) => entry.id === current.id);
  const status =
    loadError ||
    (deletingId === current.id ? "正在删除……" : states[current.id]) ||
    (persisted ? "已保存" : "");

  function select(id: string) {
    selectedRef.current = id;
    setSelected(id);
    setNotice("");
    setImageError("");
  }
  function replaceEntries(items: Entry[]) {
    entriesRef.current = items;
    setEntries(items);
  }
  function persist(entry: Entry) {
    if (removed.current.has(entry.id) || deletingRef.current.has(entry.id))
      return;
    const version = (versions.current.get(entry.id) || 0) + 1;
    versions.current.set(entry.id, version);
    dirty.current.set(entry.id, entry);
    setStates((previous) => ({ ...previous, [entry.id]: "保存中" }));
    void saveEntry(entry)
      .then(() => {
        if (removed.current.has(entry.id) || deletingRef.current.has(entry.id))
          return;
        if (dirty.current.get(entry.id) === entry)
          dirty.current.delete(entry.id);
        if (versions.current.get(entry.id) === version)
          setStates((previous) => ({ ...previous, [entry.id]: "已保存" }));
      })
      .catch(() => {
        if (
          !removed.current.has(entry.id) &&
          !deletingRef.current.has(entry.id) &&
          versions.current.get(entry.id) === version
        ) {
          setStates((previous) => ({ ...previous, [entry.id]: "保存失败" }));
        }
      });
  }
  function commit(entry: Entry) {
    if (removed.current.has(entry.id) || deletingRef.current.has(entry.id))
      return;
    const exists = entriesRef.current.some((item) => item.id === entry.id);
    if (!exists && !hasContent(entry)) {
      if (draftRef.current.id === entry.id) {
        draftRef.current = entry;
        setDraft(entry);
      }
      return;
    }
    replaceEntries(
      exists
        ? entriesRef.current.map((item) =>
            item.id === entry.id ? entry : item,
          )
        : [entry, ...entriesRef.current],
    );
    if (draftRef.current.id === entry.id && !selectedRef.current) {
      selectedRef.current = entry.id;
      setSelected(entry.id);
    }
    setNotice("");
    setDeleteError("");
    persist(entry);
  }
  function findEntry(id: string) {
    return (
      entriesRef.current.find((entry) => entry.id === id) ||
      (draftRef.current.id === id ? draftRef.current : undefined)
    );
  }
  function edit(patch: Partial<Entry>) {
    const entry = findEntry(selectedRef.current || draftRef.current.id);
    if (entry) commit({ ...entry, ...patch, updatedAt: Date.now() });
  }
  function updateBlock(id: string, text: string) {
    const entry = findEntry(selectedRef.current || draftRef.current.id);
    if (entry)
      edit({
        blocks: entry.blocks.map((block) =>
          block.id === id && block.type === "text" ? { ...block, text } : block,
        ),
      });
  }
  function newPage() {
    const next = newEntry();
    draftRef.current = next;
    setDraft(next);
    select("");
    setDeleteError("");
  }
  async function insertImages(
    target: { entryId: string; blockId: string },
    files: FileList,
  ) {
    const captured = findEntry(target.entryId);
    if (!captured) return;
    const images: File[] = [];
    let failed = false;
    for (const file of [...files]) {
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        image.src = url;
        await image.decode();
        images.push(file);
      } catch {
        failed = true;
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    if (failed)
      setImageError(
        "有照片无法读取，请选择有效的 JPG、PNG 或其他浏览器支持的图片。",
      );
    else setImageError("");
    if (
      !images.length ||
      removed.current.has(target.entryId) ||
      deletingRef.current.has(target.entryId)
    )
      return;
    const entry = findEntry(target.entryId) || captured;
    const blocks: Block[] = images.flatMap((file) => [
      {
        id: crypto.randomUUID(),
        type: "image" as const,
        file,
        name: file.name,
      },
      textBlock(),
    ]);
    const next = [...entry.blocks];
    const index = next.findIndex((block) => block.id === target.blockId);
    next.splice(index < 0 ? next.length : index + 1, 0, ...blocks);
    commit({ ...entry, blocks: next, updatedAt: Date.now() });
  }
  async function remove(id: string) {
    if (deletingRef.current.size) return;
    const entry = entriesRef.current.find((item) => item.id === id);
    if (!entry) return;
    deletingRef.current.add(id);
    setDeletingId(id);
    setDeleteError("");
    setNotice("");
    try {
      await deleteEntry(id);
      removed.current.add(id);
      dirty.current.delete(id);
      const index = entriesRef.current.findIndex((item) => item.id === id);
      const remaining = entriesRef.current.filter((item) => item.id !== id);
      replaceEntries(remaining);
      if (selectedRef.current === id) {
        const neighbor = remaining[Math.min(index, remaining.length - 1)];
        if (neighbor) select(neighbor.id);
        else newPage();
      }
      setNotice("已删除");
      window.clearTimeout(noticeTimer.current);
      noticeTimer.current = window.setTimeout(() => setNotice(""), 3000);
    } catch {
      // A failed delete must preserve the most recent edit, including saves cancelled above.
      deletingRef.current.delete(id);
      persist(entry);
      setDeleteError(id);
    } finally {
      deletingRef.current.delete(id);
      setDeletingId("");
    }
  }
  function retrySave() {
    for (const entry of dirty.current.values()) persist(entry);
  }

  return {
    entries,
    selected,
    select,
    current,
    ready,
    persisted,
    status,
    notice,
    deleteError,
    imageError,
    deletingId,
    edit,
    updateBlock,
    newPage,
    insertImages,
    remove,
    retrySave,
  };
}
