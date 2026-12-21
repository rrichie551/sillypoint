export interface Question {
  id: string;
  clue: string;
  answer: string;
  venue: string;
  city: string;
  country: string;
  lat: number;
  lon: number;
  year: number;
  fact: string;
  difficulty: 1 | 2 | 3;
  tags: string[];
  source: string;
}

export interface Host { name: string; handle?: string; url?: string }

export interface Round {
  number: number; // No. 1 is launch day; 0 means practice
  date: string; // YYYY-MM-DD, or "practice"
  host?: Host;
  questions: Question[];
}
