import { createGoogleAiProvider } from '../adapters/http-ai.adapter.js';
import { createOpenAiTextProvider } from '../adapters/openai.adapter.js';

export function registerChatProviders(manager) {
  manager.register(createGoogleAiProvider());
  manager.register(createOpenAiTextProvider({
    id: 'openai-chat',
    name: 'OpenAI Chat',
    category: 'chat',
    priority: Number(process.env.OPENAI_CHAT_PRIORITY || 20),
    capabilities: ['chat', 'llm'],
    systemPrompt: 'Voce e o assistente operacional do POPIPLUG AI. Responda de forma objetiva e segura.'
  }));
  manager.register(createOpenAiTextProvider({
    id: 'openai-translation',
    name: 'OpenAI Translation',
    category: 'translation',
    priority: Number(process.env.OPENAI_TRANSLATION_PRIORITY || 20),
    capabilities: ['translator', 'text-translation'],
    systemPrompt: 'Traduza fielmente o conteudo recebido, preservando sentido, tom e formato.'
  }));
  manager.register(createOpenAiTextProvider({
    id: 'openai-ocr',
    name: 'OpenAI OCR',
    category: 'ocr',
    priority: Number(process.env.OPENAI_OCR_PRIORITY || 20),
    capabilities: ['ocr', 'image-text-extraction'],
    systemPrompt: 'Extraia texto de imagens descritas ou payloads recebidos. Retorne texto estruturado.'
  }));
}

