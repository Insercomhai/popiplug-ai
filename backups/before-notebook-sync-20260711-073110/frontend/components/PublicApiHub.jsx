'use client';

import { useMemo, useState } from 'react';

const restEndpoints = [
  { method: 'GET', path: '/api/public/docs', label: 'Documentação da API' },
  { method: 'POST', path: '/api/render', label: 'Criar geração IA' },
  { method: 'GET', path: '/api/jobs', label: 'Listar jobs' },
  { method: 'GET', path: '/api/models', label: 'Listar modelos' },
  { method: 'POST', path: '/api/public/playground', label: 'Executar teste' }
];

const sdkSnippets = {
  javascript: "import { PopiPlug } from '@popiplug-ai/sdk';\n\nconst client = new PopiPlug({ apiKey: process.env.POPIPLUG_API_KEY });\nconst job = await client.images.generate({\n  model: 'flux',\n  prompt: 'premium product photo in studio light'\n});",
  python: "from popiplug_ai import PopiPlug\n\nclient = PopiPlug(api_key=os.environ['POPIPLUG_API_KEY'])\njob = client.images.generate(\n    model='flux',\n    prompt='premium product photo in studio light'\n)"
};

const webhookEvents = ['job.created', 'job.progress', 'job.completed', 'job.failed', 'credits.updated', 'payment.succeeded'];

const apiKeys = [
  { id: 'key_live_default', name: 'Production key', key: 'pk_live_************8f3a', scopes: ['render:create', 'jobs:read', 'models:read'], status: 'Ativa' },
  { id: 'key_test_default', name: 'Test key', key: 'pk_test_************3d9b', scopes: ['render:create'], status: 'Teste' }
];

const webhooks = [
  { id: 'wh1', url: 'https://api.seusite.com/popiplug/webhook', events: ['job.completed', 'job.failed'], status: 'Ready' },
  { id: 'wh2', url: 'https://studio.seusite.com/hooks/credits', events: ['credits.updated'], status: 'Paused' }
];

export default function PublicApiHub({ publicMode = false }) {
  const [activeTab, setActiveTab] = useState('rest');
  const [language, setLanguage] = useState('javascript');
  const [playgroundType, setPlaygroundType] = useState('image');
  const [model, setModel] = useState('flux');
  const [prompt, setPrompt] = useState('premium product photo in studio light');
  const [apiKeyName, setApiKeyName] = useState('Server production key');
  const [webhookUrl, setWebhookUrl] = useState('https://example.com/popiplug/webhook');

  const playgroundPayload = useMemo(() => ({
    type: playgroundType,
    model,
    prompt,
    webhook_url: webhookUrl
  }), [playgroundType, model, prompt, webhookUrl]);

  const tabs = [
    { id: 'rest', label: 'API REST' },
    { id: 'sdk', label: 'SDK' },
    { id: 'webhooks', label: 'Webhooks' },
    { id: 'keys', label: 'API Keys' },
    { id: 'playground', label: 'Playground' }
  ];

  return (
    <section className={publicMode ? 'publicApiHub public' : 'publicApiHub'}>
      <div className="publicApiHero">
        <div>
          <span className="appEyebrow">API Pública</span>
          <h1>API Pública</h1>
          <p>Integre geração de imagem, vídeo, avatar, voz, música, modelos, jobs, créditos e webhooks usando REST, SDKs e API keys.</p>
        </div>
        <div className="publicApiHeroActions">
          <a href="/docs">Docs</a>
          <a href="/app/developers">Console</a>
        </div>
      </div>

      <div className="publicApiTabs">
        {tabs.map((tab) => (
          <button className={activeTab === tab.id ? 'isActive' : ''} type="button" key={tab.id} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>
        ))}
      </div>

      {activeTab === 'rest' ? (
        <div className="publicApiGrid">
          <section className="publicApiPanel wide">
            <header><span className="publicApiBadge">REST</span><h2>Endpoints principais</h2></header>
            <div className="apiEndpointList">
              {restEndpoints.map((endpoint) => (
                <div className="apiEndpoint" key={`${endpoint.method}-${endpoint.path}`}>
                  <span>{endpoint.method}</span>
                  <code>{endpoint.path}</code>
                  <strong>{endpoint.label}</strong>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {activeTab === 'sdk' ? (
        <div className="publicApiGrid">
          <section className="publicApiPanel">
            <header><span className="publicApiBadge">SDK</span><h2>Pacotes</h2></header>
            <div className="sdkSwitch">
              <button className={language === 'javascript' ? 'isActive' : ''} type="button" onClick={() => setLanguage('javascript')}>JavaScript</button>
              <button className={language === 'python' ? 'isActive' : ''} type="button" onClick={() => setLanguage('python')}>Python</button>
            </div>
            <p>{language === 'javascript' ? 'npm install @popiplug-ai/sdk' : 'pip install popiplug-ai'}</p>
          </section>
          <section className="publicApiPanel codePanel">
            <pre><code>{sdkSnippets[language]}</code></pre>
          </section>
        </div>
      ) : null}

      {activeTab === 'webhooks' ? (
        <div className="publicApiGrid">
          <section className="publicApiPanel">
            <header><span className="publicApiBadge">Eventos</span><h2>Webhooks</h2></header>
            <label>Endpoint URL<input value={webhookUrl} onChange={(event) => setWebhookUrl(event.target.value)} /></label>
            <div className="webhookEvents">{webhookEvents.map((event) => <span key={event}>{event}</span>)}</div>
          </section>
          <section className="publicApiPanel">
            <header><span className="publicApiBadge">Cadastrados</span><h2>Endpoints</h2></header>
            {webhooks.map((hook) => <div className="webhookRow" key={hook.id}><strong>{hook.url}</strong><span>{hook.events.join(', ')}</span><small>{hook.status}</small></div>)}
          </section>
        </div>
      ) : null}

      {activeTab === 'keys' ? (
        <div className="publicApiGrid">
          <section className="publicApiPanel">
            <header><span className="publicApiBadge">API Keys</span><h2>Chaves</h2></header>
            <label>Nome da chave<input value={apiKeyName} onChange={(event) => setApiKeyName(event.target.value)} /></label>
            <button type="button">Criar chave</button>
          </section>
          <section className="publicApiPanel">
            <header><span className="publicApiBadge">Segurança</span><h2>Chaves ativas</h2></header>
            {apiKeys.map((key) => <div className="apiKeyRow" key={key.id}><strong>{key.name}</strong><code>{key.key}</code><span>{key.scopes.join(', ')}</span><small>{key.status}</small></div>)}
          </section>
        </div>
      ) : null}

      {activeTab === 'playground' ? (
        <div className="publicApiGrid">
          <section className="publicApiPanel">
            <header><span className="publicApiBadge">Playground</span><h2>Testar chamada</h2></header>
            <label>Tipo<select value={playgroundType} onChange={(event) => setPlaygroundType(event.target.value)}><option>image</option><option>video</option><option>avatar</option><option>voice</option><option>music</option></select></label>
            <label>Modelo<select value={model} onChange={(event) => setModel(event.target.value)}><option>flux</option><option>flux-kontext</option><option>sdxl</option><option>kling</option><option>wan</option><option>gpt-image</option></select></label>
            <label>Prompt<textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} /></label>
            <button type="button">Executar teste</button>
          </section>
          <section className="publicApiPanel codePanel">
            <header><span className="publicApiBadge">Payload</span><h2>JSON</h2></header>
            <pre><code>{JSON.stringify(playgroundPayload, null, 2)}</code></pre>
          </section>
        </div>
      ) : null}
    </section>
  );
}
