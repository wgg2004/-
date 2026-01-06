export interface LoveLetterParams {
  partnerName: string;
  yourName: string;
  occasion: string;
  tone: 'romantic' | 'funny' | 'poetic' | 'passionate';
}

export enum AppState {
  INTRO = 'INTRO',
  GENERATOR = 'GENERATOR'
}