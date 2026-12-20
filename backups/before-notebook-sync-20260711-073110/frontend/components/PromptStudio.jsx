'use client';

import { useMemo, useState } from 'react';

const promptTemplates = [
  { id: 'product', name: 'Produto premium', category: 'Imagem', prompt: 'Foto de produto premium em estudio, iluminacao suave, fundo limpo, detalhes nitidos' },
  { id: 'avatar', name: 'Avatar apresentador', category: 'Avatar', prompt: 'Apresentador profissional, expressao confiante, figurino moderno, fundo de estudio' },
  { id: 'video', name: 'Cena cinematica', category: 'Video', prompt: 'Cena cinematica com movimento suave de camera, luz natural, atmosfera premium' },
  { id: 'voice', name: 'Narracao comercial', category: 'Voz', prompt: 'Tom claro, confiante e amigavel, ritmo medio, diccao natural' },
  { id: 'music', name: 'Trilha inspiradora', category: 'Musica', prompt: 'Trilha inspiradora, energia crescente, percussao leve, sintetizadores modernos' }
];

const libraryItems = [
  'Retrato editorial com fundo urbano e luz de recorte',
  'Anuncio vertical para produto de tecnologia com composicao limpa',
  'Cena de abertura para video institucional com camera dolly-in',
  'Voz de apresentador para tutorial rapido de plataforma SaaS',
  'Efeito sonoro curto para confirmacao de acao em interface'
];

const historyItems = [
  { id: 'h1', title: 'Campanha PopiPlug Studio', date: 'Hoje', status: 'Salvo' },
  { id: 'h2', title: 'Avatar para onboarding', date: 'Ontem', status: 'Reutilizavel' },
  { id: 'h3', title: 'Trilha social vertical', date: 'Esta semana', status: 'Favorito' }
];

export default function PromptStudio() {
  const [templateId, setTemplateId] = useState(promptTemplates[0].id);
  const [subject, setSubject] = useState('');
  const [style, setStyle] = useState('cinematico');
  const [lighting, setLighting] = useState('luz suave');
  const [format, setFormat] = useState('vertical 9:16');
  const [negativePrompt, setNegativePrompt] = useState('baixa qualidade, borrado, artefatos, texto ilegivel');

  const template = useMemo(
    () => promptTemplates.find((item) => item.id === templateId) || promptTemplates[0],
    [templateId]
  );

  const builtPrompt = useMemo(() => {
    const parts = [template.prompt, subject && `assunto: ${subject}`, `estilo: ${style}`, `iluminacao: ${lighting}`, `formato: ${format}`].filter(Boolean);
    return parts.join(', ');
  }, [template, subject, style, lighting, format]);

  function useLibraryPrompt(prompt) {
    setSubject(prompt);
  }

  return (
    <section className="promptStudio">
      <div className="promptStudioHero">
        <div>
          <span className="appEyebrow">Prompt Studio</span>
          <h1>Prompt Studio</h1>
          <p>Construa prompts consistentes para imagem, video, avatar, voz e musica usando templates, biblioteca, prompt negativo e historico.</p>
        </div>
        <div className="promptStudioHeroActions">
          <a href="/app/image">Imagem</a>
          <a href="/app/video">Video</a>
          <a href="/app/avatar">Avatar</a>
        </div>
      </div>

      <div className="promptStudioGrid">
        <form className="promptStudioPanel">
          <header>
            <span className="promptStudioBadge">Prompt Builder</span>
            <h2>Construtor</h2>
          </header>

          <label>
            Template
            <select value={templateId} onChange={(event) => setTemplateId(event.target.value)}>
              {promptTemplates.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
          </label>

          <label>
            Assunto ou objetivo
            <textarea value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Descreva produto, cena, personagem, voz ou musica..." />
          </label>

          <div className="promptStudioControls">
            <label>
              Estilo
              <select value={style} onChange={(event) => setStyle(event.target.value)}>
                <option>cinematico</option>
                <option>realista</option>
                <option>editorial</option>
                <option>social premium</option>
              </select>
            </label>
            <label>
              Luz / Tom
              <select value={lighting} onChange={(event) => setLighting(event.target.value)}>
                <option>luz suave</option>
                <option>alto contraste</option>
                <option>tom amigavel</option>
                <option>energia crescente</option>
              </select>
            </label>
            <label>
              Formato
              <select value={format} onChange={(event) => setFormat(event.target.value)}>
                <option>vertical 9:16</option>
                <option>horizontal 16:9</option>
                <option>quadrado 1:1</option>
                <option>audio 30s</option>
              </select>
            </label>
          </div>

          <label>
            Negative Prompt
            <textarea value={negativePrompt} onChange={(event) => setNegativePrompt(event.target.value)} />
          </label>
        </form>

        <aside className="promptStudioPanel promptStudioOutput">
          <header>
            <span className="promptStudioBadge">Prompt final</span>
            <h2>{template.name}</h2>
          </header>
          <div className="promptStudioResult">
            <strong>Prompt</strong>
            <p>{builtPrompt}</p>
          </div>
          <div className="promptStudioResult negative">
            <strong>Negative Prompt</strong>
            <p>{negativePrompt}</p>
          </div>
          <div className="promptStudioActions">
            <button type="button">Salvar</button>
            <button type="button">Copiar</button>
            <button type="button">Enviar para geracao</button>
          </div>
        </aside>
      </div>

      <div className="promptStudioSections">
        <section className="promptStudioPanel">
          <header>
            <span className="promptStudioBadge">Prompt Templates</span>
            <h2>Templates</h2>
          </header>
          {promptTemplates.map((item) => (
            <button className="promptTemplateCard" type="button" key={item.id} onClick={() => setTemplateId(item.id)}>
              <strong>{item.name}</strong>
              <span>{item.category}</span>
              <small>{item.prompt}</small>
            </button>
          ))}
        </section>

        <section className="promptStudioPanel">
          <header>
            <span className="promptStudioBadge">Prompt Library</span>
            <h2>Biblioteca</h2>
          </header>
          {libraryItems.map((item) => (
            <button className="promptLibraryItem" type="button" key={item} onClick={() => useLibraryPrompt(item)}>
              {item}
            </button>
          ))}
        </section>

        <section className="promptStudioPanel">
          <header>
            <span className="promptStudioBadge">Prompt History</span>
            <h2>Historico</h2>
          </header>
          {historyItems.map((item) => (
            <div className="promptHistoryItem" key={item.id}>
              <strong>{item.title}</strong>
              <span>{item.date}</span>
              <small>{item.status}</small>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
}
