export interface Source {
  uri: string;
  title: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  sources?: Source[];
  isBook?: boolean;
  bookContent?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  options: ChatOptions;
}

export interface ChatOptions {
  useThinking: boolean;
  useSearch: boolean;
  useDeepSearch: boolean;
  useBookGeneration: boolean;
  numPages: number;
}