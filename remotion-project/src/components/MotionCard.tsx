import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BulletCue, CalloutCue, MotionCue, StatCue } from "../types";

const FONT_FAMILY =
  '"Inter", "Plus Jakarta Sans", "DejaVu Sans", "Liberation Sans", sans-serif';

type MotionCardProps = {
  cue: MotionCue;
  durationInFrames: number;
};

const StatCardBody: React.FC<{ cue: StatCue; frame: number; fps: number }> = ({
  cue,
  frame,
  fps,
}) => {
  const numPop = spring({
    frame: Math.max(0, frame - 3),
    fps,
    config: { damping: 12, stiffness: 210, mass: 0.7 },
  });
  const numScale = interpolate(numPop, [0, 1], [0.8, 1]);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        padding: "32px 44px",
      }}
    >
      <div
        style={{
          color: "#FACC15",
          fontSize: 108,
          fontWeight: 900,
          lineHeight: 1,
          letterSpacing: "-0.03em",
          fontVariantNumeric: "tabular-nums",
          transform: `scale(${numScale})`,
          textShadow: "0 8px 28px rgba(250, 204, 21, 0.25)",
        }}
      >
        {cue.value}
      </div>
      <div
        style={{
          marginTop: 14,
          color: "#F1F5F9",
          fontSize: 32,
          fontWeight: 700,
          lineHeight: 1.25,
        }}
      >
        {cue.label}
      </div>
    </div>
  );
};

const CalloutCardBody: React.FC<{ cue: CalloutCue }> = ({ cue }) => {
  return (
    <div
      style={{
        borderLeft: "8px solid #FACC15",
        padding: "26px 32px",
        textAlign: "left",
      }}
    >
      {cue.title ? (
        <div
          style={{
            color: "#FACC15",
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            marginBottom: 10,
          }}
        >
          {cue.title}
        </div>
      ) : null}
      <div
        style={{
          color: "#FFFFFF",
          fontSize: 36,
          fontWeight: 700,
          lineHeight: 1.3,
        }}
      >
        {cue.text}
      </div>
    </div>
  );
};

const BulletCardBody: React.FC<{
  cue: BulletCue;
  frame: number;
  fps: number;
}> = ({ cue, frame, fps }) => {
  return (
    <div
      style={{
        padding: "26px 34px",
        textAlign: "left",
      }}
    >
      {cue.title ? (
        <div
          style={{
            color: "#FACC15",
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            marginBottom: 18,
          }}
        >
          {cue.title}
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {cue.items.map((item, idx) => {
          const itemProgress = spring({
            frame: Math.max(0, frame - (4 + idx * 8)),
            fps,
            config: { damping: 14, stiffness: 200, mass: 0.7 },
          });
          const itemX = interpolate(itemProgress, [0, 1], [-28, 0]);

          return (
            <div
              key={`${idx}-${item}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                opacity: itemProgress,
                transform: `translateX(${itemX}px)`,
              }}
            >
              <div
                style={{
                  minWidth: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: "#FACC15",
                  color: "#0A0E18",
                  fontSize: 22,
                  fontWeight: 900,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {idx + 1}
              </div>
              <div
                style={{
                  color: "#FFFFFF",
                  fontSize: 32,
                  fontWeight: 700,
                  lineHeight: 1.25,
                }}
              >
                {item}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MotionCard: React.FC<MotionCardProps> = ({
  cue,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterProgress = spring({
    frame,
    fps,
    config: { damping: 15, stiffness: 180, mass: 0.8 },
  });

  const exitWindow = Math.min(10, Math.floor(durationInFrames / 3));
  const exitStart = Math.max(0, durationInFrames - exitWindow);
  const exitProgress =
    exitWindow > 0
      ? interpolate(frame, [exitStart, durationInFrames], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  const translateY =
    interpolate(enterProgress, [0, 1], [34, 0]) +
    interpolate(exitProgress, [0, 1], [0, 20]);
  const scale = interpolate(enterProgress, [0, 1], [0.94, 1]);
  const opacity =
    interpolate(enterProgress, [0, 1], [0, 1]) * (1 - exitProgress);

  const renderBody = () => {
    switch (cue.type) {
      case "stat":
        return <StatCardBody cue={cue} frame={frame} fps={fps} />;
      case "callout":
        return <CalloutCardBody cue={cue} />;
      case "bullet":
        return <BulletCardBody cue={cue} frame={frame} fps={fps} />;
    }
  };

  return (
    <div
      style={{
        position: "absolute",
        bottom: 500,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        padding: "0 80px",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          width: cue.type === "stat" ? "auto" : "100%",
          minWidth: cue.type === "stat" ? 540 : undefined,
          maxWidth: 880,
          backgroundColor: "rgba(12, 17, 28, 0.9)",
          border: "1px solid rgba(255, 255, 255, 0.16)",
          borderRadius: 24,
          boxShadow: "0 22px 54px rgba(0, 0, 0, 0.5)",
          overflow: "hidden",
          transform: `translateY(${translateY}px) scale(${scale})`,
          opacity,
          fontFamily: FONT_FAMILY,
        }}
      >
        {renderBody()}
      </div>
    </div>
  );
};
