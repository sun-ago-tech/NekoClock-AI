export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export enum AppState {
  IDLE = 'IDLE',
  EDITING_IMAGE = 'EDITING_IMAGE',
  DETECTING_BOARD = 'DETECTING_BOARD',
  READY = 'READY',
  ERROR = 'ERROR'
}

export interface ClockData {
  hours: string;
  minutes: string;
}

export type BoardShape = 'rectangle' | 'circle' | 'cloud';

export interface ClockStyle {
  fontFamily: string;
  color: string;
}
