'use client';

import { useMemo, useState } from 'react';
import { apiPost } from '../lib/api';

const studioConfig = {
  avatar: {
    eyebrow: 'AI Avatar Studio',
    title: 'Avatar IA',
    description: 'Crie avatares, apresentadores, influenciadores virtuais e personagens falantes para campanhas e conteudo.',
    primaryAction: 'Gerar avatar',
    outputLabel: 'Preview do avatar',
    tools: [
      { id: 'avatar', name: 'Avatar', detail: 'Gere identidade visual, estilo e perfil do avatar.' },
      { id: 'talking-avatar', name: 'Talking Avatar', detail: 'Anime fala, expressao e presenca em video.' },
      { id: 'ai-influencer', name: 'AI Influencer', detail: 'Crie personagem para redes sociais e campanhas.' },
      { id: 'ai-presenter', name: 'AI Presenter', detail: 'Monte apresentador para aulas, vendas e produtos.' }
    ],
    presets: ['Realista', 'Studio', 'Social', 'Corporate'],
    fields: ['aspect', 'persona', 'style', 'voice', 'seed'],
    needsUpload: ['talking-avatar', 'ai-influencer', 'ai-presenter']
  },
  video: {
    eyebrow: 'AI Video Studio',
    title: 'Video IA',
    description: 'Crie, estenda e refine videos com controles de movimento, camera, personagem e sincronizacao.',
    primaryAction: 'Gerar video',
    outputLabel: 'Preview do video',
    tools: [
      { id: 'text-to-video', name: 'Text to Video', detail: 'Gere cenas completas a partir de prompt.' },
      { id: 'image-to-video', name: 'Image to Video', detail: 'Anime uma imagem com movimento controlado.' },
      { id: 'video-extend', name: 'Video Extend', detail: 'Estenda duracao mantendo continuidade visual.' },
      { id: 'lip-sync', name: 'Lip Sync', detail: 'Sincronize fala, voz e boca do personagem.' },
      { id: 'motion-brush', name: 'Motion Brush', detail: 'Defina areas e direcao de movimento.' },
      { id: 'camera-control', name: 'Camera Control', detail: 'Controle pan, zoom, dolly e orbit.' },
      { id: 'consistent-character', name: 'Consistent Character', detail: 'Mantenha identidade do personagem entre cenas.' },
      { id: 'frame-interpolation', name: 'Frame Interpolation', detail: 'Aumente fluidez com quadros intermediarios.' }
    ],
    presets: ['Cinematico', 'Produto', 'Avatar', 'Social vertical'],
    fields: ['duration', 'aspect', 'motion', 'camera', 'seed'],
    needsUpload: ['image-to-video', 'video-extend', 'lip-sync', 'motion-brush', 'consistent-character', 'frame-interpolation']
  },
  voice: {
    eyebrow: 'AI Voice Studio',
    title: 'Voice IA',
    description: 'Produza fala, clone vozes, transforme audio, duble videos e traduza conteudo falado.',
    primaryAction: 'Gerar audio',
    outputLabel: 'Preview do audio',
    tools: [
      { id: 'text-to-speech', name: 'Text to Speech', detail: 'Transforme texto em voz natural.' },
      { id: 'voice-clone', name: 'Voice Clone', detail: 'Crie uma voz a partir de amostra autorizada.' },
      { id: 'voice-changer', name: 'Voice Changer', detail: 'Altere timbre, estilo e energia da voz.' },
      { id: 'dub', name: 'Dub', detail: 'Duble video ou audio mantendo ritmo.' },
      { id: 'translator', name: 'Translator', detail: 'Traduza fala entre idiomas.' }
    ],
    presets: ['Narrador', 'Comercial', 'Podcast', 'Personagem'],
    fields: ['voice', 'language', 'speed', 'emotion', 'seed'],
    needsUpload: ['voice-clone', 'voice-changer', 'dub', 'translator']
  },
  music: {
    eyebrow: 'AI Music Studio',
    title: 'Music IA',
    description: 'Crie trilhas, musica de fundo, letras e efeitos sonoros para producao multimidia.',
    primaryAction: 'Gerar musica',
    outputLabel: 'Preview da faixa',
    tools: [
      { id: 'music-generator', name: 'Music Generator', detail: 'Componha uma faixa completa por prompt.' },
      { id: 'background-music', name: 'Background Music', detail: 'Gere trilha de fundo para videos e apps.' },
      { id: 'lyrics', name: 'Lyrics', detail: 'Crie letras com estrutura, tema e tom.' },
      { id: 'sound-effects', name: 'Sound Effects', detail: 'Produza efeitos curtos para cenas e interface.' }
    ],
    presets: ['Cinematico', 'Pop', 'Corporate', 'Ambiente'],
    fields: ['duration', 'genre', 'mood', 'tempo', 'seed'],
    needsUpload: []
  }
};

const fieldOptions = {
  duration: ['5s', '10s', '30s', '60s'],
  aspect: ['16:9', '9:16', '1:1', '4:5'],
  motion: ['Suave', 'Dinamico', 'Rapido', 'Minimalista'],
  camera: ['Estatica', 'Pan', 'Zoom', 'Orbit'],
  voice: ['Popi Natural', 'Popi Studio', 'Popi Warm', 'Popi Bright'],
  language: ['Portugues', 'Ingles', 'Espanhol', 'Frances'],
  speed: ['0.85x', '1x', '1.15x', '1.3x'],
  emotion: ['Neutro', 'Animado', 'Calmo', 'Dramatico'],
  genre: ['Pop', 'Trap', 'Cinematico', 'Eletronico'],
  mood: ['Inspirador', 'Energetico', 'Tenso', 'Relaxado'],
  tempo: ['Lento', 'Medio', 'Rapido', 'Variavel'],
  seed: ['Auto', 'Fixar seed', 'Variacao A', 'Variacao B'],
  persona: ['Criador', 'Especialista', 'Apresentador', 'Influencer'],
  style: ['Realista', 'Editorial', '3D', 'Cinematico']
};

function getTool(config, id) {
  return config.tools.find((tool) => tool.id === id) || config.tools[0];
}

export default function MediaStudio({ type }) {
  const config = studioConfig[type] || studioConfig.video;
  const [activeTool, setActiveTool] = useState(config.tools[0].id);
  const [prompt, setPrompt] = useState('');
  const [reference, setReference] = useState('');
  const [preset, setPreset] = useState(config.presets[0]);
  const [status, setStatus] = useState('Pronto para configurar uma nova geracao.');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const tool = useMemo(() => getTool(config, activeTool), [activeTool, config]);
  const uploadRequired = config.needsUpload.includes(activeTool);

  async function submitJob(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setStatus(`Enviando ${tool.name} para o provedor de IA configurado...`);

    try {
      const response = await apiPost('/api/ai/generate', {
        category: type,
        operation: activeTool,
        tool: activeTool,
        prompt,
        reference,
        options: { preset }
      });
      setStatus(`${tool.name} aceito por ${response.provider}. Status: ${response.result?.status || response.result?.type || 'processando'}.`);
    } catch (error) {
      setStatus(error.message || 'Falha ao enviar para o provedor de IA. Verifique a configuracao no backend.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className={`mediaStudio mediaStudio-${type}`}>
      <div className="mediaStudioHero">
        <div>
          <span className="appEyebrow">{config.eyebrow}</span>
          <h1>{config.title}</h1>
          <p>{config.description}</p>
        </div>
        <div className="mediaStudioHeroActions">
          <a href="/app/projects">Projetos</a>
          <a href="/app/running">Fila</a>
        </div>
      </div>

      <div className="mediaStudioTools" aria-label="Ferramentas do studio">
        {config.tools.map((item) => (
          <button
            className={item.id === activeTool ? 'isActive' : ''}
            type="button"
            key={item.id}
            onClick={() => setActiveTool(item.id)}
          >
            <strong>{item.name}</strong>
            <span>{item.detail}</span>
          </button>
        ))}
      </div>

      <div className="mediaStudioWorkspace">
        <form className="mediaStudioPanel" onSubmit={submitJob}>
          <header>
            <span className="mediaStudioBadge">{tool.name}</span>
            <h2>Configuracao</h2>
            <p>{tool.detail}</p>
          </header>

          {uploadRequired ? (
            <label className="mediaStudioDropzone">
              <strong>Referencia obrigatoria</strong>
              <span>Envie imagem, video ou audio conforme a ferramenta selecionada.</span>
              <input type="file" onChange={(event) => setReference(event.target.files?.[0]?.name || '')} />
              {reference ? <small>{reference}</small> : null}
            </label>
          ) : null}

          <label>
            Prompt principal
            <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="Descreva o resultado que deseja criar..." />
          </label>

          <label>
            Preset
            <select value={preset} onChange={(event) => setPreset(event.target.value)}>
              {config.presets.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>

          <div className="mediaStudioControlGrid">
            {config.fields.map((field) => (
              <label key={field}>
                {field.replace('-', ' ')}
                <select defaultValue={fieldOptions[field]?.[0]}>
                  {fieldOptions[field]?.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            ))}
          </div>

          <button className="mediaStudioGenerate" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Enviando...' : config.primaryAction}
          </button>
          <div className="mediaStudioStatus">{status}</div>
        </form>

        <aside className="mediaStudioPreview">
          <header>
            <span className="mediaStudioBadge">{config.outputLabel}</span>
            <h2>{tool.name}</h2>
          </header>
          <div className={`mediaStudioCanvas ${type} ${activeTool}`}>
            <div>
              <strong>{tool.name}</strong>
              <p>{prompt || 'O preview sera exibido aqui quando o backend de geracao retornar o resultado.'}</p>
            </div>
          </div>
          <div className="mediaStudioResultActions">
            <button type="button">Salvar</button>
            <button type="button">Baixar</button>
            <button type="button">Publicar</button>
          </div>
        </aside>
      </div>

      <div className="mediaStudioQueue">
        <h2>Pipeline</h2>
        <div className="mediaStudioPipeline">
          <div><span>1</span><strong>Entrada</strong><small>Prompt, referencia e controles.</small></div>
          <div><span>2</span><strong>Renderizacao</strong><small>Fila preparada para backend de IA.</small></div>
          <div><span>3</span><strong>Entrega</strong><small>Salvar em projetos, downloads e historico.</small></div>
        </div>
      </div>
    </section>
  );
}


