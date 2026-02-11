
export interface HistoryItem {
  issue: string;
  fullIssue: string;
  number: number;
  size: 'Big' | 'Small';
  color: 'Red' | 'Green' | 'Violet' | 'Red-Violet' | 'Green-Violet';
}

export interface Prediction {
  targetIssue: string;
  predictedSize: 'Big' | 'Small';
  primaryNumber: number;
  secondaryNumber: number;
  analysis: string;
  confidence: number;
  timestamp: number;
  isLocal?: boolean;
}

export interface ApiState {
  history: HistoryItem[];
  currentIssue: string;
  lastFetched: number;
  isLoading: boolean;
  error: string | null;
}

export const getWingoColor = (num: number): HistoryItem['color'] => {
  if (num === 0) return 'Red-Violet';
  if (num === 5) return 'Green-Violet';
  if ([1, 3, 7, 9].includes(num)) return 'Green';
  return 'Red';
};
