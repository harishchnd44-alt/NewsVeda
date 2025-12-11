export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface GroundingMetadata {
  groundingChunks: GroundingChunk[];
  groundingSupports?: any[];
  searchEntryPoint?: any;
  webSearchQueries?: string[];
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  sources?: GroundingChunk[];
  timestamp: Date;
  isError?: boolean;
}

export enum AppMode {
  NEWS = 'news',
  FACT_CHECK = 'fact_check',
  CHAT = 'chat'
}

export interface NewsCategory {
  id: string;
  name: string;
  icon: string;
  prompt: string;
}
