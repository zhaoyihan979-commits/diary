import { useEffect, useRef, useState } from "react";
import Tape from "./Tape";
import {
  type CustomTape,
  type TapeSource,
  deleteTape,
  musicStorageError,
  saveTape,
  validateAudio,
} from "./tape-storage";

type Props = {
  tapes: TapeSource[];
  customTapes: CustomTape[];
  selectedId: string;
  changing: boolean;
  loadError: string;
  loading: boolean;
  onRetry: () => void;
  onClose: () => void;
  onSelect: (id: string) => void;
  onSaved: (tape: CustomTape) => void;
  onDeleted: (id: string) => void;
};

export default function TapeBox(props: Props) {
  const [draft, setDraft] = useState<CustomTape | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const alive = useRef(true);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    alive.current = true;
    panel.current?.querySelector<HTMLElement>("button")?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (busyRef.current) return;
        if (draftRef.current) {
          setDraft(null);
          setError("");
        } else props.onClose();
      }
      if (event.key !== "Tab") return;
      const controls = [
        ...(panel.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input:not(:disabled)",
        ) || []),
      ].filter((control) => control.getClientRects().length);
      const first = controls[0],
        last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", keyboard, true);
    return () => {
      alive.current = false;
      document.removeEventListener("keydown", keyboard, true);
    };
  }, []);

  async function chooseFile(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("正在检查音频……");
    setError("");
    try {
      await validateAudio(file);
      if (!alive.current) return;
      setDraft({
        id: crypto.randomUUID(),
        name: file.name.replace(/\.[^.]+$/, "") || "未命名磁带",
        color: "#b6bca1",
        file,
        fileName: file.name,
        createdAt: Date.now(),
      });
      setMessage("");
    } catch (error) {
      if (alive.current) {
        setError(
          error instanceof Error
            ? error.message
            : "无法读取音频，请重新选择文件。",
        );
        setMessage("");
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  async function confirmSave() {
    if (!draft || !draft.name.trim() || busy) return;
    const record = { ...draft, name: draft.name.trim() };
    setBusy(true);
    setError("");
    setMessage("正在保存……");
    try {
      await saveTape(record);
      props.onSaved(record);
      if (alive.current) {
        setDraft(null);
        setMessage("已保存");
      }
    } catch (error) {
      if (alive.current) {
        setError(musicStorageError(error));
        setMessage("");
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  async function remove(tape: CustomTape) {
    if (
      busy ||
      props.changing ||
      !window.confirm(`删除磁带「${tape.name}」及其音频文件？`)
    )
      return;
    setBusy(true);
    setMessage("正在删除……");
    setError("");
    try {
      await deleteTape(tape.id);
      props.onDeleted(tape.id);
      if (alive.current) setMessage("已删除");
    } catch (error) {
      if (alive.current) {
        setError(musicStorageError(error));
        setMessage("");
      }
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  return (
    <div className="tape-box-scrim">
      <section
        ref={panel}
        className="open-tape-box"
        role="dialog"
        aria-modal="true"
        aria-label="磁带收纳盒"
      >
        <header className="box-lid">
          <div>
            <h1>{draft ? "制作一盘磁带" : "磁带收纳盒"}</h1>
            <small>存于此浏览器</small>
          </div>
          <button
            className="box-close"
            disabled={busy}
            onClick={() => {
              if (draft) {
                setDraft(null);
                setError("");
                setMessage("");
              } else props.onClose();
            }}
          >
            {draft ? "取消" : "收起盒子"}
          </button>
        </header>
        {draft ? (
          <form
            className="tape-workbench"
            onSubmit={(event) => {
              event.preventDefault();
              void confirmSave();
            }}
          >
            <div className="draft-preview">
              <Tape
                name={draft.name || "未命名磁带"}
                color={draft.color}
                side="A"
              />
            </div>
            <label>
              磁带名称
              <input
                autoFocus
                aria-label="磁带名称"
                maxLength={100}
                required
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                disabled={busy}
              />
            </label>
            <label className="label-color">
              纸标签颜色
              <input
                aria-label="纸标签颜色"
                type="color"
                value={draft.color}
                onChange={(event) =>
                  setDraft({ ...draft, color: event.target.value })
                }
                disabled={busy}
              />
            </label>
            <p className="audio-file-name">
              {draft.fileName} · {(draft.file.size / 1024 / 1024).toFixed(1)} MB
            </p>
            <button
              className="save-tape"
              type="submit"
              disabled={busy || !draft.name.trim()}
            >
              {busy ? "正在保存……" : "确认保存"}
            </button>
          </form>
        ) : (
          <div className="box-interior" aria-label="盒内磁带">
            {props.tapes.map((tape) => {
              const custom = props.customTapes.find(
                (item) => item.id === tape.id,
              );
              return (
                <div className="boxed-tape" key={tape.id}>
                  <button
                    className={`box-tape-select ${props.selectedId === tape.id ? "selected" : ""}`}
                    aria-label={`装入磁带 ${tape.name}`}
                    aria-pressed={props.selectedId === tape.id}
                    disabled={busy || props.changing}
                    onClick={() => props.onSelect(tape.id)}
                  >
                    <Tape
                      name={tape.name}
                      color={tape.color}
                      side={custom ? "A" : tape.id}
                    />
                    <span>
                      {props.selectedId === tape.id ? "已装入" : "装入录音机"}
                    </span>
                  </button>
                  {custom && (
                    <div className="tape-tools">
                      <button
                        disabled={busy || props.changing}
                        aria-label={`编辑磁带 ${tape.name}`}
                        onClick={() => {
                          setDraft(custom);
                          setError("");
                          setMessage("");
                        }}
                      >
                        改名与换色
                      </button>
                      <button
                        disabled={busy || props.changing}
                        aria-label={`删除磁带 ${tape.name}`}
                        onClick={() => void remove(custom)}
                      >
                        删除
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <button
              className="blank-tape"
              aria-label="录入新磁带"
              disabled={busy || props.loading}
              onClick={() => {
                setError("");
                setMessage("");
                input.current?.click();
              }}
            >
              <Tape name="录入新磁带" color="#e0d3b6" side="＋" />
              <span>选择本机音频</span>
            </button>
          </div>
        )}
        <footer className="box-feedback" aria-live="polite">
          {props.loading && <p>正在打开收纳盒……</p>}
          {props.loadError && (
            <p role="alert">
              {props.loadError}{" "}
              <button onClick={props.onRetry}>重新读取</button>
            </p>
          )}
          {error && (
            <p className="tape-error" role="alert">
              {error}
            </p>
          )}
          {message && <p role="status">{message}</p>}
        </footer>
        <input
          ref={input}
          hidden
          type="file"
          accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.opus,.webm,.mp4"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            void chooseFile(file);
          }}
        />
      </section>
    </div>
  );
}
