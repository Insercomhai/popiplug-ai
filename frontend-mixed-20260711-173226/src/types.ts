export interface Artwork {
  id: string;
  prompt: string;
  negativePrompt: string;
  imageUrl: string;
  aspectRatio: string;
  model: string;
  createdAt?: string;
  likes: number;
  views: number;
  author?: string;
  category: string;
  isCustom: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export enum AppTab {
  DISCOVER = "descobrir",
  GENERATE = "gerador",
  TOOLS = "ferramentas",
  BUDDY = "buddy",
}

export interface GeneratorSettings {
  prompt: string;
  negativePrompt: string;
  aspectRatio: string;
  model: string;
  category: string;
  upscaler: boolean;
  steps: number;
  cfgScale: number;
}
