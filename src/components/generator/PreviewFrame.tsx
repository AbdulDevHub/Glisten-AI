"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";

import {
  buildPreviewDocument,
  isPreviewMessage,
} from "@/lib/generator/preview";

export type PreviewWidth = "desktop" | "phone";

/** Desktop renders at this width and is scaled down to fit. */
const DESKTOP_WIDTH = 1280;
const PHONE_WIDTH = 390;

/**
 * Runs generated code in a sealed frame. `allow-scripts` without
 * `allow-same-origin` gives it an opaque origin: no cookies, storage or access
 * to this page. Never add allow-same-origin here.
 */
export default function PreviewFrame({
  code,
  width,
  onError,
}: {
  code: string;
  width: PreviewWidth;
  onError: (message: string | null) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState("");
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    let current = true;
    onError(null);
    buildPreviewDocument(code).then(
      (next) => current && setHtml(next),
      (error: unknown) => {
        if (!current) return;
        setHtml("");
        onError(error instanceof Error ? error.message : String(error));
      },
    );
    return () => {
      current = false;
    };
  }, [code, onError]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // The frame's origin is opaque ("null"), so identify it by its window.
      if (!frame.current || event.source !== frame.current.contentWindow)
        return;
      if (isPreviewMessage(event.data) && event.data.type === "error") {
        onError(String(event.data.message).slice(0, 500));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onError]);

  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const frameWidth =
    width === "phone"
      ? Math.min(PHONE_WIDTH, size.width)
      : Math.max(DESKTOP_WIDTH, size.width);
  const scale = width === "phone" ? 1 : size.width / frameWidth;

  return (
    <div ref={box} className="relative size-full overflow-hidden">
      {html && size.width > 0 && (
        <iframe
          ref={frame}
          title="Live preview"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          srcDoc={html}
          style={{
            width: frameWidth,
            height: size.height / scale,
            transform: `scale(${scale})`,
          }}
          className={clsx(
            "absolute top-0 max-w-none origin-top-left bg-white",
            width === "phone" ? "inset-x-0 mx-auto" : "left-0",
          )}
        />
      )}
    </div>
  );
}
