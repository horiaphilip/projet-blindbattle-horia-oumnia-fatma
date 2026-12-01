import { Difficulty, Theme } from './game';

export type { Theme } from './game';

export interface Track {
  id: number;
  deezerId: number;
  title: string;
  artist: string;
  album: string | null;
  coverUrl: string | null;
  rank: number;
  durationSeconds: number;
  hasPreview: boolean;
}

export interface ThemeDetail {
  theme: Theme;
  difficulty: Difficulty;
  tracks: Track[];
}

export interface Artist {
  id: number;
  name: string;
  pictureUrl: string | null;
}
