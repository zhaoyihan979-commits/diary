import { useEffect, useRef, useState } from "react";
export const lightLevels = ["关灯", "微光", "常亮", "明亮"] as const;
export type LightLevel = (typeof lightLevels)[number];
export function initialLight(): LightLevel {
  try {
    const value = localStorage.getItem("cassette-diary-light");
    if (lightLevels.includes(value as LightLevel)) return value as LightLevel;
  } catch {}
  return "常亮";
}
export default function Lamp({
  level,
  onChange,
  room = false,
}: {
  level: LightLevel;
  onChange: (value: LightLevel) => void;
  room?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return (
    <div
      ref={ref}
      className={room ? "lamp-control room-lamp-control" : "lamp-control"}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
    >
      <button
        className="lamp-trigger"
        aria-label="调节台灯亮度"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {room ? (
          <span>调节台灯</span>
        ) : (
          <>
            <svg
              width="19"
              height="22"
              viewBox="0 0 24 26"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M8 18c0-4-4-5-4-10a8 8 0 0 1 16 0c0 5-4 6-4 10M8 18h8M9 22h6M10 25h4"
                stroke="currentColor"
                strokeWidth="1.7"
              />
            </svg>
            <span>{level}</span>
          </>
        )}
      </button>
      {open && (
        <div className="lamp-popover" role="group" aria-label="台灯亮度">
          {lightLevels.map((value) => (
            <button
              key={value}
              aria-pressed={value === level}
              onClick={() => {
                onChange(value);
                setOpen(false);
                ref.current
                  ?.querySelector<HTMLButtonElement>(".lamp-trigger")
                  ?.focus({ preventScroll: true });
              }}
            >
              {value}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
