import React from "react";
import { CalculateMetadataFunction, Composition } from "remotion";
import { PodcastClip } from "./PodcastClip";
import {
  PodcastClipProps,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "./types";

const defaultProps: PodcastClipProps = {
  durationInSeconds: 6,
  hookTitle: "Kenapa Otak Lupa 70% Materi dalam 24 Jam?",
  topicTag: "Neuroscience",
  words: [
    { word: "Tahukah", start: 0.1, end: 0.42 },
    { word: "kamu", start: 0.44, end: 0.74 },
    { word: "tujuh", start: 0.76, end: 1.08 },
    { word: "puluh", start: 1.1, end: 1.42 },
    { word: "persen", start: 1.44, end: 1.78 },
    { word: "materi", start: 1.8, end: 2.15 },
    { word: "hilang", start: 2.18, end: 2.52 },
    { word: "dalam", start: 2.54, end: 2.86 },
    { word: "sehari?", start: 2.88, end: 3.25 },
    { word: "Kuncinya", start: 3.35, end: 3.72 },
    { word: "adalah", start: 3.74, end: 4.08 },
    { word: "ulang", start: 4.1, end: 4.42 },
    { word: "berkala", start: 4.44, end: 4.82 },
    { word: "hari", start: 4.85, end: 5.14 },
    { word: "satu,", start: 5.16, end: 5.42 },
    { word: "tiga,", start: 5.44, end: 5.68 },
    { word: "dan", start: 5.7, end: 5.82 },
    { word: "tujuh.", start: 5.84, end: 5.98 },
  ],
  cues: [
    {
      type: "stat",
      start: 0.8,
      end: 3.1,
      value: "70%",
      label: "Materi hilang dalam 24 jam tanpa pengulangan",
    },
    {
      type: "bullet",
      start: 3.4,
      end: 5.9,
      title: "Spaced Repetition",
      items: [
        "Review ringkas di hari ke-1",
        "Uji ingatan di hari ke-3",
        "Praktik aktif di hari ke-7",
      ],
    },
  ],
};

const calculateMetadata: CalculateMetadataFunction<PodcastClipProps> = ({
  props,
}) => {
  const safeDuration = Math.max(1, props.durationInSeconds || 6);
  return {
    durationInFrames: Math.max(1, Math.round(safeDuration * VIDEO_FPS)),
    fps: VIDEO_FPS,
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
  };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="PodcastClip"
      component={PodcastClip}
      durationInFrames={Math.round(defaultProps.durationInSeconds * VIDEO_FPS)}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      defaultProps={defaultProps}
      calculateMetadata={calculateMetadata}
    />
  );
};
