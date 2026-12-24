export type LocalDocument = {
  id: string;
  title: string;
  createdAt: number;
  size: number;
  pageCount: number;
  pageTexts: string[];
  thumbnail: string | null;
};

export type ProcessingProgress = {
  percent: number;
  message: string;
};
