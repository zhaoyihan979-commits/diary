import type React from "react";

export default function Tape({
  name,
  color,
  side,
  playing = false,
}: {
  name: string;
  color: string;
  side: string;
  playing?: boolean;
}) {
  return (
    <div
      className={`physical-tape ${playing ? "running" : ""}`}
      style={{ "--tape-color": color } as React.CSSProperties}
    >
      <div className="paper-label">
        <span>{side.toUpperCase()}</span>
        <strong>{name}</strong>
      </div>
      <div className="spool-window">
        <i className="reel" />
        <span className="magnetic-strip" />
        <i className="reel" />
      </div>
      <div className="tape-base">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
