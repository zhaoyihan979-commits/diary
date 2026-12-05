import { type RefObject, useEffect, useRef, useState } from "react";

export type View = "room" | "recorder" | "diary";
function readView(): View {
  const params = new URL(location.href).searchParams;
  const value = params.get("view");
  if (value === "room" || value === "recorder" || value === "diary")
    return value;
  return params.get("feature") === "music" ? "recorder" : "room";
}
function address(view: View) {
  const url = new URL(location.href);
  url.searchParams.delete("feature");
  url.searchParams.set("view", view);
  return url;
}

export default function useRoomNavigation(
  scene: RefObject<HTMLDivElement | null>,
  recorder: RefObject<HTMLButtonElement | null>,
  diary: RefObject<HTMLButtonElement | null>,
) {
  const [view, setView] = useState<View>(readView);
  const viewRef = useRef(view);
  const [closeup, setCloseup] = useState<Exclude<View, "room"> | null>(
    view === "room" ? null : view,
  );
  const [moving, setMoving] = useState(false);
  const [camera, setCamera] = useState({ x: 50, y: 50, panX: 0, panY: 0 });
  const timer = useRef<number | undefined>(undefined);

  function aim(next: Exclude<View, "room">) {
    const target = (
      next === "recorder" ? recorder : diary
    ).current?.getBoundingClientRect();
    const image = scene.current?.getBoundingClientRect();
    if (!target || !image) return;
    const x = target.left + target.width / 2,
      y = target.top + target.height / 2;
    setCamera({
      x: ((x - image.left) / image.width) * 100,
      y: ((y - image.top) / image.height) * 100,
      panX: (innerWidth / 2 - x) * 0.18,
      panY: (innerHeight / 2 - y) * 0.18,
    });
  }
  function navigate(next: View, push = true) {
    if (next === viewRef.current) return;
    if (next !== "room") {
      aim(next);
      setCloseup(next);
    }
    viewRef.current = next;
    setView(next);
    setMoving(true);
    if (push) history.pushState({ view: next }, "", address(next));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(
      () => setMoving(false),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 120 : 360,
    );
  }
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  useEffect(() => {
    history.replaceState(
      { view: viewRef.current },
      "",
      address(viewRef.current),
    );
    if (viewRef.current !== "room") aim(viewRef.current);
    const pop = () => {
      const next = readView();
      navigateRef.current(next, false);
      history.replaceState({ view: next }, "", address(next));
    };
    window.addEventListener("popstate", pop);
    return () => {
      window.removeEventListener("popstate", pop);
      window.clearTimeout(timer.current);
    };
  }, []);
  return { view, closeup, moving, camera, navigate };
}
