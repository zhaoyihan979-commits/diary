import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type ImageBlock, entryLabel } from "./storage";
import { assetUrl, closeups } from "./assets";
import type useJournal from "./useJournal";
import type { TapeSource } from "./tape-storage";

function Picture({ block }: { block: ImageBlock }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const value = URL.createObjectURL(block.file);
    setUrl(value);
    return () => URL.revokeObjectURL(value);
  }, [block.file]);
  return <img src={url || undefined} alt={block.name} />;
}

function Paragraph({
  value,
  id,
  onChange,
}: {
  value: string;
  id: string;
  onChange: (value: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function resize() {
    const field = ref.current;
    if (field) {
      field.style.height = "auto";
      field.style.height = `${field.scrollHeight}px`;
      if (
        document.activeElement === field &&
        field.selectionEnd === field.value.length
      ) {
        requestAnimationFrame(() => {
          const page = field.closest(".writing-page");
          if (!page) return;
          const overflow =
            field.getBoundingClientRect().bottom -
            page.getBoundingClientRect().bottom;
          if (overflow > 0) page.scrollTop += overflow + 20;
        });
      }
    }
  }
  useLayoutEffect(resize, [value]);
  useEffect(() => {
    const field = ref.current;
    if (!field) return;
    let width = field.clientWidth;
    const observer = new ResizeObserver(() => {
      if (field.clientWidth !== width) {
        width = field.clientWidth;
        resize();
      }
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, []);
  return (
    <textarea
      ref={ref}
      className="paragraph"
      data-block={id}
      aria-label="日记正文"
      placeholder="把今天，慢慢写下来……"
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export default function Diary({
  journal,
  music,
  soundtrack,
}: {
  journal: ReturnType<typeof useJournal>;
  soundtrack: {
    current?: TapeSource;
    linked?: TapeSource;
    loading: boolean;
    loadError: string;
    play: (id: string) => void;
    error: string;
  };
  music: {
    name?: string;
    color?: string;
    playing: boolean;
    position: number;
    disabled: boolean;
    toggle: () => void;
    choose: () => void;
  };
}) {
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const insertion = useRef<{ entryId: string; blockId: string } | null>(null);
  const { current, entries } = journal;
  const deleting = journal.deletingId === current.id;
  const attachment = current.soundtrack;
  const playingAttachment =
    music.playing && soundtrack.current?.id === attachment?.tapeId;

  useEffect(() => {
    if (!menuOpen) return;
    menu.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    const outside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [menuOpen]);
  useEffect(() => setMenuOpen(false), [current.id]);

  function confirmRemove(id = current.id) {
    const entry = entries.find((item) => item.id === id);
    if (!entry) return;
    const date = new Date(entry.createdAt).toLocaleDateString("zh-CN");
    setMenuOpen(false);
    if (
      window.confirm(
        `删除「${entryLabel(entry)}」？\n${date}\n这篇日记和其中的照片将从此浏览器删除。`,
      )
    )
      void journal.remove(id);
    else menuButton.current?.focus({ preventScroll: true });
  }
  const feedback =
    journal.notice ||
    (journal.deleteError ? "删除失败，请重试" : "") ||
    journal.imageError ||
    journal.status;
  return (
    <div className={`diary-content ${catalogOpen ? "catalog-open" : ""}`}>
      <div
        className="diary-music"
        style={
          { "--label-color": music.color || "#d5c4a4" } as React.CSSProperties
        }
        aria-label="当前播放的磁带"
      >
        <div>
          <small>当前播放</small>
          <strong>{music.name || "去选磁带"}</strong>
          <time>
            {Math.floor(music.position / 60)}:
            {Math.floor(music.position % 60)
              .toString()
              .padStart(2, "0")}
          </time>
        </div>
        <button
          aria-label={
            music.name
              ? music.playing
                ? "暂停当前音乐"
                : "继续当前音乐"
              : "去选磁带"
          }
          disabled={music.disabled}
          onPointerDown={(event) => event.preventDefault()}
          onClick={music.name ? music.toggle : music.choose}
        >
          {music.name ? (music.playing ? "暂停" : "播放") : "选带"}
        </button>
      </div>
      <div className="book-object">
        <img
          className="object-photo"
          src={assetUrl(closeups.diary)}
          alt="木桌上摊开的皮面日记，等宽的纸页中间是自然书脊阴影"
        />
        <button
          className="catalog-bookmark"
          aria-label={catalogOpen ? "关闭目录" : "打开目录"}
          aria-expanded={catalogOpen}
          onClick={() => setCatalogOpen(!catalogOpen)}
        >
          目录
        </button>
        <div className="book-spread">
          <aside className="entry-list">
            <h1>日记目录</h1>
            <nav aria-label="日记列表">
              {entries.map((entry) => (
                <button
                  key={entry.id}
                  className={journal.selected === entry.id ? "active" : ""}
                  aria-current={
                    journal.selected === entry.id ? "page" : undefined
                  }
                  onClick={() => {
                    journal.select(entry.id);
                    setCatalogOpen(false);
                  }}
                >
                  <time>
                    {new Date(entry.createdAt).toLocaleDateString("zh-CN", {
                      year: "numeric",
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </time>
                  <strong>{entryLabel(entry)}</strong>
                </button>
              ))}
            </nav>
            <button
              className="new-page"
              disabled={!journal.ready || Boolean(journal.deletingId)}
              onClick={() => {
                journal.newPage();
                setCatalogOpen(false);
              }}
            >
              新的一页
            </button>
          </aside>
          <article className="writing-page" key={current.id}>
            <div className="page-heading">
              <div className="page-date">
                {new Date(current.createdAt).toLocaleDateString("zh-CN", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  weekday: "long",
                })}
              </div>
              {journal.persisted && (
                <div
                  ref={menu}
                  className="entry-actions"
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && menuOpen) {
                      event.stopPropagation();
                      setMenuOpen(false);
                      menuButton.current?.focus();
                    }
                  }}
                >
                  <button
                    ref={menuButton}
                    className="entry-menu-button"
                    aria-label="本篇日记菜单"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    disabled={deleting}
                    onClick={() => setMenuOpen(!menuOpen)}
                  >
                    …
                  </button>
                  {menuOpen && (
                    <div className="entry-menu" role="menu">
                      <button role="menuitem" onClick={() => confirmRemove()}>
                        删除本篇
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            <fieldset
              className="entry-fields"
              disabled={!journal.ready || deleting}
            >
              <input
                className="entry-title"
                aria-label="日记标题"
                placeholder="给今天起个名字"
                value={current.title}
                onChange={(event) =>
                  journal.edit({ title: event.target.value })
                }
              />
              <div className="entry-soundtrack">
                {attachment && (
                  <div
                    className="soundtrack-slip"
                    style={
                      {
                        "--tape-ink":
                          soundtrack.linked?.color || attachment.color,
                      } as React.CSSProperties
                    }
                  >
                    <div>
                      <small>夹在这一篇的磁带</small>
                      <strong>
                        {soundtrack.linked?.name || attachment.name}
                      </strong>
                    </div>
                    {soundtrack.linked ? (
                      <button
                        type="button"
                        disabled={music.disabled || playingAttachment}
                        onClick={() => soundtrack.play(attachment.tapeId)}
                      >
                        {playingAttachment ? "正在播放" : "播放这盘"}
                      </button>
                    ) : (
                      <small>
                        {soundtrack.loading
                          ? "正在读取磁带…"
                          : soundtrack.loadError
                            ? "磁带暂时无法读取"
                            : "磁带已移除"}
                      </small>
                    )}
                    <button
                      type="button"
                      className="soundtrack-text"
                      onClick={() => journal.edit({ soundtrack: undefined })}
                    >
                      取下
                    </button>
                  </div>
                )}
                {soundtrack.current &&
                  attachment?.tapeId !== soundtrack.current.id && (
                    <button
                      type="button"
                      className="soundtrack-text"
                      disabled={music.disabled}
                      onClick={() => {
                        const tape = soundtrack.current;
                        if (tape)
                          journal.edit({
                            soundtrack: {
                              tapeId: tape.id,
                              name: tape.name,
                              color: tape.color,
                            },
                          });
                      }}
                    >
                      {attachment ? "换成当前磁带" : "夹入当前磁带"}
                    </button>
                  )}
                {soundtrack.error && (
                  <small role="alert">{soundtrack.error}</small>
                )}
              </div>
              <div className="blocks">
                {current.blocks.map((block) => (
                  <div className="block" key={block.id}>
                    {block.type === "text" ? (
                      <Paragraph
                        id={block.id}
                        value={block.text}
                        onChange={(value) =>
                          journal.updateBlock(block.id, value)
                        }
                      />
                    ) : (
                      <figure>
                        <Picture block={block} />
                        <button
                          className="remove-image"
                          aria-label={`删除图片 ${block.name}`}
                          onClick={() =>
                            journal.edit({
                              blocks: current.blocks.filter(
                                (item) => item.id !== block.id,
                              ),
                            })
                          }
                        >
                          删除图片
                        </button>
                      </figure>
                    )}
                    <button
                      className="insert-image"
                      aria-label="在此段后插入图片"
                      onClick={() => {
                        insertion.current = {
                          entryId: current.id,
                          blockId: block.id,
                        };
                        upload.current?.click();
                      }}
                    >
                      插入照片
                    </button>
                  </div>
                ))}
              </div>
            </fieldset>
          </article>
        </div>
        <footer
          className={`save-status ${journal.deleteError || journal.imageError || journal.status === "保存失败" ? "has-error" : ""}`}
          role="status"
        >
          <span>{feedback}</span>
          {journal.status === "保存失败" && (
            <button onClick={journal.retrySave}>重试保存</button>
          )}
          {journal.deleteError && (
            <button onClick={() => confirmRemove(journal.deleteError)}>
              重试删除
            </button>
          )}
        </footer>
      </div>
      <input
        ref={upload}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          if (insertion.current && event.target.files?.length)
            void journal.insertImages(insertion.current, event.target.files);
          event.target.value = "";
        }}
      />
    </div>
  );
}
