import React, { useMemo } from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { WordTiming } from "../types";

const FONT_FAMILY =
  '"Inter", "Plus Jakarta Sans", "DejaVu Sans", "Liberation Sans", sans-serif';
const WORDS_PER_CHUNK = 3;

type WordChunk = {
  words: WordTiming[];
  start: number;
  end: number;
};

type KineticSubtitleProps = {
  words: WordTiming[];
};

const groupWordsIntoChunks = (words: WordTiming[]): WordChunk[] => {
  const chunks: WordChunk[] = [];
  for (let i = 0; i < words.length; i += WORDS_PER_CHUNK) {
    const slice = words.slice(i, i + WORDS_PER_CHUNK);
    if (slice.length > 0) {
      chunks.push({
        words: slice,
        start: slice[0].start,
        end: slice[slice.length - 1].end,
      });
    }
  }
  return chunks;
};

export const KineticSubtitle: React.FC<KineticSubtitleProps> = ({ words }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  const chunks = useMemo(() => groupWordsIntoChunks(words), [words]);

  const activeChunk = chunks.find(
    (chunk) => currentTime >= chunk.start && currentTime <= chunk.end,
  );

  if (!activeChunk) {
    return null;
  }

  let activeWordIndex = activeChunk.words.findIndex(
    (w) => currentTime >= w.start && currentTime <= w.end,
  );

  if (activeWordIndex === -1) {
    for (let i = activeChunk.words.length - 1; i >= 0; i--) {
      if (currentTime >= activeChunk.words[i].start) {
        activeWordIndex = i;
        break;
      }
    }
  }

  return (
    <div
      style={{
        position: "absolute",
        bottom: 250,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        padding: "0 72px",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: "14px 36px",
          maxWidth: 940,
          textAlign: "center",
          fontFamily: FONT_FAMILY,
        }}
      >
        {activeChunk.words.map((item, idx) => {
          const isActive = idx === activeWordIndex;
          const wordStartFrame = Math.round(item.start * fps);
          const popProgress = isActive
            ? spring({
                frame: Math.max(0, frame - wordStartFrame),
                fps,
                config: { damping: 12, stiffness: 280, mass: 0.5 },
              })
            : 0;
          const scale = isActive
            ? interpolate(popProgress, [0, 1], [1.0, 1.12])
            : 1;

          return (
            <span
              key={`${item.start}-${item.word}-${idx}`}
              style={{
                display: "inline-block",
                padding: "0 4px",
                fontSize: 62,
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: "-0.02em",
                color: isActive ? "#FACC15" : "#FFFFFF",
                transform: `scale(${scale})`,
                WebkitTextStroke: "10px #080C14",
                paintOrder: "stroke fill",
                textShadow:
                  "0 6px 18px rgba(0, 0, 0, 0.92), 0 2px 4px rgba(0, 0, 0, 0.95)",
              }}
            >
              {item.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};
