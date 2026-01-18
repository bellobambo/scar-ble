export type GameInitResponse = {
  type: 'game-init';
  postId: string;
  username: string;
  grid: string[][];
  dailyDate: string;
  userScore: number;
  timeLimit: number;
};

export type SubmitWordResponse = {
  type: 'word-submit';
  valid: boolean;
  word: string;
  points: number;
  totalScore: number;
  message?: string;
};

export type GameEndResponse = {
  type: 'game-end';
  finalScore: number;
  username: string;
  dailyDate: string;
};

export type Position = {
  row: number;
  col: number;
};

export type SubmitWordRequest = {
  word: string;
  positions: Position[];
};
