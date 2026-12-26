import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

const FONT_FAMILY =
  '"Inter", "Plus Jakarta Sans", "DejaVu Sans", "Liberation Sans", sans-serif';

type HookTitleProps = {
  hookTitle: string;
  topicTag?: string;
  durationInFrames: number;
};

export const HookTitle: React.FC<HookTitleProps> = ({
  hookTitle,
  topicTag,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 170, mass: 0.8 },
  });

  const exitStart = Math.max(0, durationInFrames - 12);
  const exitProgress = interpolate(
    frame,
    [exitStart, durationInFrames],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const translateY =
    interpolate(enterProgress, [0, 1], [-44, 0]) +
    interpolate(exitProgress, [0, 1], [0, -24]);
  const scale = interpolate(enterProgress, [0, 1], [0.92, 1]);
  const opacity =
    interpolate(enterProgress, [0, 1], [0, 1]) * (1 - exitProgress);

  return (
    <div
      style={{
        position: "absolute",
        top: 140,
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
          width: "100%",
          maxWidth: 920,
          backgroundColor: "rgba(10, 14, 24, 0.88)",
          border: "1px solid rgba(255, 255, 255, 0.14)",
          borderLeft: "8px solid #FACC15",
          borderRadius: 22,
          padding: "26px 32px",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.45)",
          transform: `translateY(${translateY}px) scale(${scale})`,
          opacity,
          fontFamily: FONT_FAMILY,
        }}
      >
        {topicTag ? (
          <div
            style={{
              display: "inline-block",
              backgroundColor: "rgba(250, 204, 21, 0.16)",
              color: "#FACC15",
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "6px 14px",
              borderRadius: 999,
              marginBottom: 14,
            }}
          >
            {topicTag}
          </div>
        ) : null}
        <div
          style={{
            color: "#FFFFFF",
            fontSize: 44,
            fontWeight: 800,
            lineHeight: 1.2,
            letterSpacing: "-0.02em",
          }}
        >
          {hookTitle}
        </div>
      </div>
    </div>
  );
};
