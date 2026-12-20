const OPENAI_API_URL = 'https://api.openai.com/v1/responses';
const DEFAULT_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const TOOL_LABELS = {
  'image-to-video': 'Imagem para video',
  'text-to-video': 'Texto para video',
  'video-to-video': 'Video para video',
  'video-translation': 'Traducao de video',
  faceswap: 'Troca de rosto',
  'talking-avatar': 'Avatar falante',
  'talking-photo': 'Foto falante',
  'image-generator': 'Gerador de imagens',
  'image-to-image': 'Imagem para imagem',
  'text-to-image': 'Texto para imagem',
  'voice-text': 'Texto para voz',
  'voice-clone': 'Clone de voz',
  'voice-changer': 'Modificador de voz',
  'ai-video-editor': 'Editor de video de IA',
  'streaming-avatar': 'Transmissao de Avatar'
};

function hasOpenAiKey() {
  const key = process.env.OPENAI_API_KEY;
  return Boolean(key && key !== 'coloque_sua_chave_aqui' && key.startsWith('sk-'));
}

function normalizeTool(value) {
  return String(value || 'image-to-video').trim().toLowerCase();
}

function cleanText(value, fallback = '') {
  return String(value || fallback).replace(/\s+/g, ' ').trim();
}

function localFallback({ tool, prompt, language = 'pt-BR' }) {
  const label = TOOL_LABELS[tool] || tool;
  const basePrompt = cleanText(prompt, 'Crie uma cena profissional, moderna e cinematicamente rica para POPIPLUG AI.');

  return {
    provider: 'local-fallback',
    model: 'popiplug-local-planner',
    language,
    title: `${label} com POPIPLUG AI`,
    prompt: basePrompt,
    enhancedPrompt: `${basePrompt} Estilo profissional, iluminacao premium, composicao limpa, detalhes realistas, movimento suave, resultado pronto para uso comercial.`,
    negativePrompt: 'baixa qualidade, texto distorcido, rosto deformado, maos ruins, marca d agua, logotipo externo, blur excessivo',
    settings: {
      quality: 'standard',
      durationSeconds: tool.includes('video') ? 5 : null,
      aspectRatio: '16:9',
      resolution: '1080p'
    },
    steps: [
      'Validar arquivo ou prompt enviado pelo usuario.',
      'Melhorar prompt e configurar parametros do modelo.',
      'Enviar job para fila de renderizacao.',
      'Salvar resultado na biblioteca do usuario.'
    ]
  };
}

async function callOpenAiJson(systemPrompt, userPayload) {
  if (!hasOpenAiKey()) {
    return null;
  }

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      input: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: JSON.stringify(userPayload)
        }
      ],
      text: {
        format: {
          type: 'json_object'
        }
      }
    })
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = body.error?.message || `OpenAI request failed with status ${response.status}`;
    const error = new Error(message);
    error.statusCode = 502;
    throw error;
  }

  const text = body.output_text || body.output?.[0]?.content?.[0]?.text || '{}';
  return JSON.parse(text);
}

export function checkAiConfig() {
  return hasOpenAiKey() ? 'configured' : 'missing';
}

export async function generateAiPlan(payload = {}) {
  const tool = normalizeTool(payload.type || payload.tool);
  const prompt = cleanText(payload.prompt || payload.description);
  const language = payload.language || 'pt-BR';

  const systemPrompt = [
    'Voce e o planejador de IA da plataforma POPIPLUG AI.',
    'Responda somente JSON valido.',
    'Crie uma resposta profissional para ferramentas de IA de imagem, video, voz e avatar.',
    'Nunca mencione AKOOL. Use sempre POPIPLUG AI.',
    'O JSON precisa ter: title, prompt, enhancedPrompt, negativePrompt, settings, steps.'
  ].join(' ');

  const fallback = localFallback({ tool, prompt, language });
  const aiResult = await callOpenAiJson(systemPrompt, {
    tool,
    toolLabel: TOOL_LABELS[tool] || tool,
    prompt,
    language,
    options: payload.options || {}
  });

  return {
    ...fallback,
    ...(aiResult || {}),
    provider: aiResult ? 'openai' : fallback.provider,
    model: aiResult ? DEFAULT_MODEL : fallback.model,
    tool,
    createdAt: new Date().toISOString()
  };
}

export async function improvePrompt(payload = {}) {
  const plan = await generateAiPlan(payload);
  return {
    provider: plan.provider,
    model: plan.model,
    prompt: plan.prompt,
    enhancedPrompt: plan.enhancedPrompt,
    negativePrompt: plan.negativePrompt,
    settings: plan.settings
  };
}

export async function moderateText(payload = {}) {
  const text = cleanText(payload.text || payload.prompt);
  const banned = ['senha', 'cartao de credito completo', 'documento falso'];
  const blocked = banned.some((item) => text.toLowerCase().includes(item));

  return {
    provider: hasOpenAiKey() ? 'openai-ready' : 'local-rules',
    allowed: !blocked,
    reason: blocked ? 'Conteudo sensivel detectado.' : 'Conteudo liberado para processamento.',
    categories: {
      sensitiveData: blocked,
      promptQuality: text.length >= 8 ? 'ok' : 'too_short'
    }
  };
}

export async function createRenderPlan(payload = {}) {
  const type = normalizeTool(payload.type || payload.tool);
  const aiPlan = await generateAiPlan({ ...payload, tool: type });

  return {
    type,
    prompt: aiPlan.enhancedPrompt || aiPlan.prompt || null,
    input: {
      tool: type,
      assetId: payload.assetId || null,
      options: payload.options || {},
      ai: aiPlan,
      createdBy: 'popiplug-backend'
    }
  };
}
