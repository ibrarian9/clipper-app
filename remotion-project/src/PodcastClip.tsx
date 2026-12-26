import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import { HookTitle } from "./components/HookTitle";
import { KineticSubtitle } from "./components/KineticSubtitle";
import { MotionCard } from "./components/MotionCard";
import { HOOK_DURATION_SECONDS, PodcastClipProps } from "./types";

export const PodcastClip: React.FC<PodcastClipProps> = ({
  hookTitle,
  topicTag,
  words,
  cues,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const hookDurationInFrames = Math.min(
    durationInFrames,
    Math.round(HOOK_DURATION_SECONDS * fps),
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#080C14" }}>
      {/* Layer 1: Cropped 9:16 30fps source video + bottom readability scrim */}
      <AbsoluteFill>
        <OffthreadVideo
          src={staticFile("clip_cropped.mp4")}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to top, rgba(6, 10, 18, 0.78) 0%, rgba(6, 10, 18, 0.28) 32%, rgba(6, 10, 18, 0) 60%)",
            pointerEvents: "none",
          }}
        />
      </AbsoluteFill>

      {/* Layer 2: Hook Title Banner (first 3.2 seconds) */}
      {hookTitle.trim().length > 0 && hookDurationInFrames > 0 ? (
        <Sequence from={0} durationInFrames={hookDurationInFrames}>
          <HookTitle
            hookTitle={hookTitle}
            topicTag={topicTag}
            durationInFrames={hookDurationInFrames}
          />
        </Sequence>
      ) : null}

      {/* Layer 3: Modular MotionCard cues (stat / callout / bullet) */}
      {cues.map((cue, index) => {
        const startFrame = Math.max(0, Math.round(cue.start * fps));
        const endFrame = Math.min(durationInFrames, Math.round(cue.end * fps));
        const cueDuration = endFrame - startFrame;
        if (cueDuration <= 0) {
          return null;
        }
        return (
          <Sequence
            key={`${cue.type}-${startFrame}-${index}`}
            from={startFrame}
            durationInFrames={cueDuration}
          >
            <MotionCard cue={cue} durationInFrames={cueDuration} />
          </Sequence>
        );
      })}

      {/* Layer 4: Kinetic Subtitle (3-word chunks in bottom safe zone) */}
      <KineticSubtitle words={words} />
    </AbsoluteFill>
  );
};
