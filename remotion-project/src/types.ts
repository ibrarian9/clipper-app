export const VIDEO_FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;
export const HOOK_DURATION_SECONDS = 3.2;

export type WordTiming = {
  word: string;
  start: number;
  end: number;
};

export type StatCue = {
  type: "stat";
  start: number;
  end: number;
  value: string;
  label: string;
};

export type CalloutCue = {
  type: "callout";
  start: number;
  end: number;
  title?: string;
  text: string;
};

export type BulletCue = {
  type: "bullet";
  start: number;
  end: number;
  title?: string;
  items: string[];
};

export type MotionCue = StatCue | CalloutCue | BulletCue;

export type PodcastClipProps = {
  durationInSeconds: number;
  hookTitle: string;
  topicTag?: string;
  words: WordTiming[];
  cues: MotionCue[];
};
