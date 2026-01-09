export interface ProgressItem {
  file: string;
  progress: number;
}

export interface WorkerMessage {
  status: string;
  file?: string;
  progress?: number;
  output?: string | number[] | Array<{ generated_text: string }>;
  generated_text?: string;
  dims?: number[];
}

export interface LanguageSelectorProps {
  type: string;
  onChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  defaultLanguage: string;
}

export interface ProgressProps {
  text: string;
  percentage: number | undefined;
}
