'use client';

import { useMemo, useState } from 'react';

const modelCatalog = [
  { id: 'flux', name: 'Flux', family: 'Imagem', status: 'Ativo', quality: 'Alta', cost: 'Médio', routes: ['Text to Image', 'Image to Image'], description: 'Modelo base para imagens comerciais, editoriais e criativas.' },
  { id: 'flux-kontext', name: 'FLUX Kontext', family: 'Imagem', status: 'Ativo', quality: 'Alta', cost: 'Médio', routes: ['Inpainting', 'Image editing'], description: 'Edição contextual com preservação de cena, produto e estilo.' },
  { id: 'sdxl', name: 'SDXL', family: 'Imagem', status: 'Ativo', quality: 'Alta', cost: 'Baixo', routes: ['Text to Image', 'Styles', 'LoRAs'], description: 'Base estável para estilos, LoRAs, checkpoints e variações rápidas.' },
  { id: 'wan', name: 'Wan', family: 'Video', status: 'Ativo', quality: 'Alta', cost: 'Médio', routes: ['Text to Video', 'Image to Video'], description: 'Modelo de vídeo para cenas curtas, movimento e continuidade visual.' },
  { id: 'kling', name: 'Kling', family: 'Video', status: 'Ativo', quality: 'Premium', cost: 'Alto', routes: ['Image to Video', 'Camera Control'], description: 'Geração de vídeo com movimento cinematográfico e controle de câmera.' },
  { id: 'hailuo', name: 'Hailuo', family: 'Video', status: 'Ativo', quality: 'Alta', cost: 'Médio', routes: ['Text to Video', 'Character'], description: 'Vídeo criativo com personagens, cenas sociais e narrativa curta.' },
  { id: 'seedance', name: 'Seedance', family: 'Video', status: 'Ativo', quality: 'Premium', cost: 'Alto', routes: ['Video Extend', 'Motion'], description: 'Modelo para movimento consistente, extensão e cenas com ritmo.' },
  { id: 'gpt-image', name: 'GPT Image', family: 'Imagem', status: 'Ativo', quality: 'Premium', cost: 'Médio', routes: ['Prompt to Image', 'Edit'], description: 'Imagem guiada por prompt com excelente aderência semântica.' },
  { id: 'veo', name: 'VEO', family: 'Video', status: 'Planejado', quality: 'Premium', cost: 'Alto', routes: ['Text to Video', 'Film'], description: 'Preparado para vídeos de alta qualidade e cenas mais longas.' },
  { id: 'pixverse', name: 'PixVerse', family: 'Video', status: 'Ativo', quality: 'Alta', cost: 'Médio', routes: ['Image to Video', 'Social'], description: 'Vídeos rápidos para campanhas, clipes sociais e variações visuais.' },
  { id: 'future', name: 'Modelos futuros', family: 'Roadmap', status: 'Preparado', quality: 'Variável', cost: 'Variável', routes: ['Plugins', 'Providers'], description: 'Camada reservada para adicionar novos providers e modelos sem reestruturar o app.' }
];

const families = ['Todos', 'Imagem', 'Video', 'Roadmap'];

export default function ModelsManager() {
  const [family, setFamily] = useState('Todos');
  const [selectedId, setSelectedId] = useState(modelCatalog[0].id);
  const [query, setQuery] = useState('');

  const filteredModels = useMemo(() => {
    const term = query.trim().toLowerCase();
    return modelCatalog.filter((model) => {
      const matchesFamily = family === 'Todos' || model.family === family;
      const matchesQuery = !term || [model.name, model.family, model.description, ...model.routes].join(' ').toLowerCase().includes(term);
      return matchesFamily && matchesQuery;
    });
  }, [family, query]);

  const selectedModel = modelCatalog.find((model) => model.id === selectedId) || modelCatalog[0];

  return (
    <section className="modelsManager">
      <div className="modelsHero">
        <div>
          <span className="appEyebrow">Modelos IA</span>
          <h1>Modelos IA</h1>
          <p>Gerencie os modelos disponíveis no PopiPlug AI, defina famílias, custos, rotas de uso e espaço para providers futuros.</p>
        </div>
        <div className="modelsHeroActions">
          <a href="/app/image">Imagem</a>
          <a href="/app/video">Video</a>
          <a href="/app/marketplace">Marketplace</a>
        </div>
      </div>

      <div className="modelsToolbar">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar modelo, rota ou provider..." />
        <div>
          {families.map((item) => (
            <button className={item === family ? 'isActive' : ''} type="button" key={item} onClick={() => setFamily(item)}>{item}</button>
          ))}
        </div>
      </div>

      <div className="modelsGrid">
        <div className="modelsList">
          {filteredModels.map((model) => (
            <button className={model.id === selectedId ? 'modelCard isActive' : 'modelCard'} type="button" key={model.id} onClick={() => setSelectedId(model.id)}>
              <span>{model.family}</span>
              <strong>{model.name}</strong>
              <small>{model.description}</small>
            </button>
          ))}
        </div>

        <aside className="modelDetail">
          <header>
            <span className="modelBadge">{selectedModel.status}</span>
            <h2>{selectedModel.name}</h2>
            <p>{selectedModel.description}</p>
          </header>
          <div className="modelStats">
            <div><span>Família</span><strong>{selectedModel.family}</strong></div>
            <div><span>Qualidade</span><strong>{selectedModel.quality}</strong></div>
            <div><span>Custo</span><strong>{selectedModel.cost}</strong></div>
          </div>
          <section>
            <h3>Rotas conectadas</h3>
            <div className="modelRoutes">
              {selectedModel.routes.map((route) => <span key={route}>{route}</span>)}
            </div>
          </section>
          <section>
            <h3>Operação</h3>
            <div className="modelOps">
              <label><input type="checkbox" defaultChecked /> Disponível no Studio</label>
              <label><input type="checkbox" defaultChecked={selectedModel.status === 'Ativo'} /> Habilitado para jobs</label>
              <label><input type="checkbox" /> Somente planos premium</label>
            </div>
          </section>
        </aside>
      </div>
    </section>
  );
}
