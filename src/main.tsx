import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { assetUrl, closeups, room, tapes as builtInTapes } from "./assets";
import Diary from "./Diary";
import Lamp, { initialLight, type LightLevel } from "./Lamp";
import useJournal from "./useJournal";
import useRoomNavigation from "./useRoomNavigation";
import "./style.css";
import Tape from "./Tape";
import TapeBox from "./TapeBox";
import { type CustomTape, type TapeSource, readTapes } from "./tape-storage";

function App() {
  const [light, setLight] = useState(initialLight);
  const [lightError, setLightError] = useState("");
  function changeLight(value: LightLevel) {
    setLight(value);
    try {
      localStorage.setItem("cassette-diary-light", value);
      setLightError("");
    } catch {
      setLightError("亮度已调整，浏览器未能保存设置。");
    }
  }
  const [selectedTapeId, setSelectedTapeId] = useState(builtInTapes[0].id);
  const [customTapes, setCustomTapes] = useState<CustomTape[]>([]);
  const [tapesLoading, setTapesLoading] = useState(true);
  const [tapesLoadError, setTapesLoadError] = useState("");
  const [boxOpen, setBoxOpen] = useState(false);
  const activeObjectUrl = useRef<string | null>(null);
  const boxTrigger = useRef<HTMLButtonElement>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState("");
  const [changingTape, setChangingTape] = useState(false);
  const changingRef = useRef(false);
  const tapeTimers = useRef<number[]>([]);
  const audio = useRef<HTMLAudioElement>(null);
  const dialog = useRef<HTMLElement>(null);
  const recorderTrigger = useRef<HTMLButtonElement>(null);
  const diaryTrigger = useRef<HTMLButtonElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const { view, closeup, moving, camera, navigate } = useRoomNavigation(
    scene,
    recorderTrigger,
    diaryTrigger,
  );
  const journal = useJournal();
  const tapes: TapeSource[] = [...builtInTapes, ...customTapes];
  const tapeIndex = Math.max(
    0,
    tapes.findIndex((item) => item.id === selectedTapeId),
  );
  const tape = tapes[tapeIndex];

  useEffect(() => {
    if (view !== "recorder") setBoxOpen(false);
  }, [view]);
  useEffect(() => {
    for (const path of Object.values(closeups)) {
      const image = new Image();
      image.src = assetUrl(path);
    }
    const viewport = window.visualViewport;
    const resize = () => {
      document.documentElement.style.setProperty(
        "--viewport-height",
        `${viewport?.height ?? innerHeight}px`,
      );
      document.documentElement.style.setProperty(
        "--viewport-top",
        `${viewport?.offsetTop ?? 0}px`,
      );
      requestAnimationFrame(() => {
        const active = document.activeElement;
        if (
          active instanceof HTMLTextAreaElement ||
          active instanceof HTMLInputElement
        )
          active.scrollIntoView({ block: "nearest" });
      });
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    return () => {
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
    };
  }, []);
  function loadCustomTapes() {
    setTapesLoading(true);
    setTapesLoadError("");
    void readTapes()
      .then(setCustomTapes)
      .catch(() => {
        setTapesLoadError("无法读取自制磁带，请检查浏览器存储权限后重试。");
      })
      .finally(() => setTapesLoading(false));
  }
  useEffect(loadCustomTapes, []);
  useEffect(
    () => () => {
      if (activeObjectUrl.current) URL.revokeObjectURL(activeObjectUrl.current);
    },
    [],
  );

  useEffect(() => () => tapeTimers.current.forEach(window.clearTimeout), []);
  useEffect(() => {
    if (audio.current) audio.current.volume = volume;
  }, [volume]);
  useEffect(() => {
    if (view === "room" || boxOpen) return;
    const previous = view;
    dialog.current?.querySelector<HTMLElement>("button")?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") navigate("room");
      if (event.key !== "Tab") return;
      const elements = [
        ...(dialog.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), textarea, [tabindex="0"]',
        ) || []),
      ].filter((item) => item.getClientRects().length);
      const first = elements[0],
        last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("keydown", keyboard);
      (previous === "recorder" ? recorderTrigger : diaryTrigger).current?.focus(
        { preventScroll: true },
      );
    };
  }, [view, boxOpen]);

  function loadTape(nextTape: TapeSource) {
    const player = audio.current!;
    player.pause();
    player.removeAttribute("src");
    player.load();
    if (activeObjectUrl.current) URL.revokeObjectURL(activeObjectUrl.current);
    activeObjectUrl.current = nextTape.file
      ? URL.createObjectURL(nextTape.file)
      : null;
    player.src = activeObjectUrl.current || assetUrl(nextTape.audio!);
    player.load();
    setSelectedTapeId(nextTape.id);
    setPosition(0);
    setDuration(0);
    setAudioError("");
  }
  function removeCustomTape(id: string) {
    if (selectedTapeId === id) loadTape(builtInTapes[0]);
    setCustomTapes((items) => items.filter((item) => item.id !== id));
  }
  function chooseTape(index: number) {
    if (index === tapeIndex || changingRef.current || !tapes[index]) return;
    const nextTape = tapes[index];
    const player = audio.current!;
    player.pause();
    player.currentTime = 0;
    changingRef.current = true;
    setChangingTape(true);
    tapeTimers.current = [
      window.setTimeout(() => {
        loadTape(nextTape);
      }, 330),
      window.setTimeout(() => {
        changingRef.current = false;
        setChangingTape(false);
      }, 820),
    ];
    setPlaying(false);
    setPosition(0);
    setDuration(0);
    setAudioError("");
  }
  async function playLoadedTape() {
    const player = audio.current!;
    try {
      setAudioError("");
      await player.play();
    } catch {
      setAudioError("音频暂时无法播放，请检查文件后重试。");
    }
  }
  function togglePlayback() {
    if (audio.current?.paused) void playLoadedTape();
    else audio.current?.pause();
  }

  function playSoundtrack(id: string) {
    if (changingRef.current) return;
    const soundtrack = tapes.find((item) => item.id === id);
    if (!soundtrack) return;
    if (id !== selectedTapeId) loadTape(soundtrack);
    // Start within the click so browsers can honour the user's playback gesture.
    void playLoadedTape();
  }
  const clock = (seconds: number) =>
    `${Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0")}:${Math.floor(seconds % 60)
      .toString()
      .padStart(2, "0")}`;
  return (
    <div className="experience" data-light={light}>
      <audio
        ref={audio}
        src={assetUrl(builtInTapes[0].audio)}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onError={(event) =>
          setAudioError(
            event.currentTarget.error?.code === MediaError.MEDIA_ERR_DECODE
              ? `「${tape.name}」的音频解码失败，文件可能已损坏，请重新导入可播放的文件。`
              : `无法播放「${tape.name}」。请检查音频文件是否完整，以及当前浏览器是否支持它的编码格式。`,
          )
        }
      />
      <main
        className="room"
        data-closeup={view !== "room"}
        data-moving={moving}
        aria-label="磁带与日记，暖光下的书桌"
        inert={view !== "room"}
      >
        <div
          className="scene"
          ref={scene}
          style={
            {
              aspectRatio: `${room.width}/${room.height}`,
              "--focus-x": `${camera.x}%`,
              "--focus-y": `${camera.y}%`,
              "--pan-x": `${camera.panX}px`,
              "--pan-y": `${camera.panY}px`,
            } as React.CSSProperties
          }
        >
          <img
            className="room-image"
            src={assetUrl(room.image)}
            alt="暖色台灯照亮木桌，左侧放着磁带录音机，右侧放着合上的日记"
          />
          <span className="room-light-wash" aria-hidden="true" />
          <span className="lamp-glow" aria-hidden="true" />
          <Lamp room level={light} onChange={changeLight} />
          <button
            ref={recorderTrigger}
            className="hotspot recorder-hotspot"
            style={{
              left: `${room.recorder.left}%`,
              top: `${room.recorder.top}%`,
              width: `${room.recorder.width}%`,
              height: `${room.recorder.height}%`,
            }}
            aria-label="打开磁带录音机"
            onClick={() => navigate("recorder")}
          >
            <span>听一盘磁带</span>
          </button>
          <button
            ref={diaryTrigger}
            className="hotspot diary-hotspot"
            style={{
              left: `${room.diary.left}%`,
              top: `${room.diary.top}%`,
              width: `${room.diary.width}%`,
              height: `${room.diary.height}%`,
            }}
            aria-label="打开日记"
            onClick={() => navigate("diary")}
          >
            <span>翻开日记</span>
          </button>
        </div>
      </main>
      {closeup !== null && (
        <div
          className={`overlay ${closeup}`}
          data-open={view !== "room"}
          aria-hidden={view === "room"}
          inert={boxOpen || view === "room"}
          style={
            {
              "--desk-image": `url("${assetUrl(closeups.desk)}")`,
              "--book-image": `url("${assetUrl(closeups.diary)}")`,
            } as React.CSSProperties
          }
          onClick={(event) => {
            if (event.target === event.currentTarget) navigate("room");
          }}
        >
          <section
            ref={dialog}
            className={closeup === "recorder" ? "player-panel" : "journal"}
            role="dialog"
            aria-modal="true"
            aria-label={closeup === "recorder" ? "磁带录音机" : "日记本"}
          >
            <header className="outside-controls">
              <Lamp level={light} onChange={changeLight} />
              <button className="quiet" onClick={() => navigate("room")}>
                返回房间
              </button>
              <button
                className="quiet"
                onClick={() =>
                  navigate(closeup === "recorder" ? "diary" : "recorder")
                }
              >
                {closeup === "recorder" ? "翻开日记" : "听磁带"}
              </button>
            </header>
            {closeup === "recorder" ? (
              <>
                <div className="recorder-object">
                  <img
                    className="object-photo"
                    src={assetUrl(closeups.recorder)}
                    alt="木桌上的深灰色录音机，金属扬声器格栅与透明磁带舱门在台灯下泛着暖光"
                  />
                  <div
                    className={`cassette-door ${changingTape ? "changing" : ""}`}
                    aria-busy={changingTape}
                  >
                    <Tape
                      name={tape.name}
                      color={tape.color}
                      side={tape.file ? "A" : tape.id}
                      playing={playing}
                    />
                    <div className="door-glass" />
                  </div>
                  <output className="counter" aria-label="播放时间">
                    <span>{clock(position)}</span>
                    <small>
                      {clock(Number.isFinite(duration) ? duration : 0)}
                    </small>
                  </output>
                  <span
                    className={`device-indicator ${playing ? "lit" : ""}`}
                    aria-label={playing ? "播放中" : "已暂停"}
                  />
                  <div className="device-keys">
                    <button
                      className={`device-key play-key ${playing ? "pressed" : ""}`}
                      aria-label="播放"
                      aria-pressed={playing}
                      disabled={changingTape}
                      onClick={() => {
                        if (!playing) void togglePlayback();
                      }}
                    >
                      <span className="play-symbol" />
                      <small>播放</small>
                    </button>
                    <button
                      className={`device-key ${!playing ? "pressed" : ""}`}
                      aria-label="暂停"
                      onClick={() => audio.current?.pause()}
                    >
                      <span className="pause-symbol" />
                      <small>暂停</small>
                    </button>
                    <button
                      className="device-key eject-key"
                      aria-label="换带"
                      disabled={changingTape}
                      onClick={() => chooseTape((tapeIndex + 1) % tapes.length)}
                    >
                      <span className="eject-symbol" />
                      <small>换带</small>
                    </button>
                  </div>
                  <label className="device-volume">
                    <span>音量</span>
                    <input
                      aria-label="音量"
                      type="range"
                      min="0"
                      max="1"
                      step="0.01"
                      value={volume}
                      onChange={(event) =>
                        setVolume(Number(event.target.value))
                      }
                    />
                  </label>
                  <button
                    ref={boxTrigger}
                    className="tape-box-trigger"
                    aria-label="打开磁带收纳盒"
                    onClick={() => setBoxOpen(true)}
                  >
                    <span className="closed-box-lid">
                      <strong>磁带收纳盒</strong>
                      <small>{tapes.length} 盘 · 打开</small>
                    </span>
                    <span className="closed-box-spines" aria-hidden="true">
                      {builtInTapes.map((item) => (
                        <i
                          key={item.id}
                          style={{ backgroundColor: item.color }}
                        >
                          {item.name}
                        </i>
                      ))}
                    </span>
                    <span className="box-latch" />
                  </button>
                </div>
                {audioError && (
                  <p className="error" role="alert">
                    {audioError}
                  </p>
                )}
              </>
            ) : (
              <Diary
                journal={journal}
                soundtrack={{
                  current: tape,
                  linked: tapes.find(
                    (item) => item.id === journal.current.soundtrack?.tapeId,
                  ),
                  loading: tapesLoading,
                  loadError: tapesLoadError,
                  play: playSoundtrack,
                  error: audioError,
                }}
                music={{
                  name: tape?.name,
                  color: tape?.color,
                  playing,
                  position,
                  disabled: changingTape,
                  toggle: () => void togglePlayback(),
                  choose: () => navigate("recorder"),
                }}
              />
            )}
          </section>
        </div>
      )}
      {boxOpen && view === "recorder" && (
        <div
          className="tape-box-layer"
          style={
            {
              "--desk-image": `url("${assetUrl(closeups.desk)}")`,
            } as React.CSSProperties
          }
        >
          <TapeBox
            tapes={tapes}
            customTapes={customTapes}
            selectedId={selectedTapeId}
            changing={changingTape}
            loading={tapesLoading}
            loadError={tapesLoadError}
            onRetry={loadCustomTapes}
            onClose={() => {
              setBoxOpen(false);
              requestAnimationFrame(() => boxTrigger.current?.focus());
            }}
            onSelect={(id) => {
              chooseTape(tapes.findIndex((item) => item.id === id));
              setBoxOpen(false);
            }}
            onSaved={(record) =>
              setCustomTapes((items) =>
                [record, ...items.filter((item) => item.id !== record.id)].sort(
                  (a, b) => b.createdAt - a.createdAt,
                ),
              )
            }
            onDeleted={removeCustomTape}
          />
        </div>
      )}
      {lightError && (
        <p className="light-error" role="status">
          {lightError}
        </p>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
