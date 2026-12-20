'use client';

import { useMemo, useState } from 'react';
import ModelShowcaseCard from './ModelShowcaseCard';
import { modelCatalog } from '../lib/modelShowcase';

// O catálogo vive em lib/modelShowcase.js — é partilhado com /models
// para as duas telas de modelos usarem os mesmos dados, cores e mídia.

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
          {filteredModels.length ? filteredModels.map((model) => (
            <ModelShowcaseCard
              key={model.id}
              model={model}
              variant="row"
              tone="light"
              selected={model.id === selectedId}
              onSelect={() => setSelectedId(model.id)}
            />
          )) : (
            <p style={{ margin: 0, padding: '18px 6px', color: '#64748b', fontSize: 13 }}>
              Nenhum modelo corresponde à busca.
            </p>
          )}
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
