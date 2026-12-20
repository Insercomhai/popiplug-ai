'use client';

import { useMemo, useState } from 'react';
import { apiPost } from '../../../lib/api';
import AppShell from '../../../components/AppShell';

const imageModes = [
  { key: 'text-to-image', label: 'Text to Image', hint: 'Crie imagens a partir de prompt.', cost: 8, needsUpload: false },
  { key: 'image-to-image', label: 'Image to Image', hint: 'Transforme uma imagem de referencia.', cost: 8, needsUpload: true },
  { key: 'inpainting', label: 'Inpainting', hint: 'Remova ou substitua areas selecionadas.', cost: 10, needsUpload: true },
  { key: 'outpainting', label: 'Outpainting', hint: 'Expanda a cena alem das bordas.', cost: 12, needsUpload: true },
  { key: 'face-swap', label: 'Face Swap', hint: 'Troque rosto para fotos e campanhas.', cost: 12, needsUpload: true },
  { key: 'background-remover', label: 'Background Remover', hint: 'Remova fundo e gere PNG limpo.', cost: 4, needsUpload: true },
  { key: 'upscaler', label: 'Upscaler', hint: 'Aumente resolucao mantendo detalhes.', cost: 6, needsUpload: true },
  { key: 'relight', label: 'Relight', hint: 'Recrie iluminacao de retratos e produtos.', cost: 8, needsUpload: true },
  { key: 'sketch', label: 'Sketch', hint: 'Transforme rascunhos em arte final.', cost: 8, needsUpload: true },
  { key: 'controlnet', label: 'ControlNet', hint: 'Controle pose, bordas, profundidade e layout.', cost: 10, needsUpload: true }
];

const presets = ['Cinematic', 'Product Photo', 'Editorial Portrait', 'Anime', 'Architecture', 'Logo', 'Fashion', 'Social Ad'];
const ratios = ['1:1', '16:9', '9:16', '4:5', '3:2'];
const quality = ['Draft', 'Standard', 'High', 'Ultra'];

export default function AppImagePage() {
  const [modeKey, setModeKey] = useState('text-to-image');
  const [prompt, setPrompt] = useState('Retrato editorial de uma criadora futurista, luz neon roxa, alto detalhe, fundo premium.');
  const [negativePrompt, setNegativePrompt] = useState('blur, watermark, low quality');
  const [ratio, setRatio] = useState('1:1');
  const [preset, setPreset] = useState('Cinematic');
  const [strength, setStrength] = useState(55);
  const [status, setStatus] = useState('Pronto para configurar uma nova geracao.');

  const mode = useMemo(() => imageModes.find((item) => item.key === modeKey) || imageModes[0], [modeKey]);

  async function submitJob(event) {
    event.preventDefault();
    setStatus(`${mode.label} sendo enviado ao provedor de imagem configurado...`);

    try {
      const response = await apiPost('/api/ai/generate', {
        category: 'image',
        operation: mode.key,
        tool: mode.key,
        prompt,
        negativePrompt,
        aspectRatio: ratio,
        options: { preset, strength }
      });
      setStatus(`${mode.label} aceito por ${response.provider}. Status: ${response.result?.status || response.result?.type || 'processando'}.`);
    } catch (error) {
      setStatus(error.message || 'Falha ao enviar para o provedor de imagem. Verifique a configuracao no backend.');
    }
  }

  return (
    <AppShell>
      <main className="aiImageModule">
        <section className="aiImageHero">
          <div>
            <span>POPIPLUG AI IMAGE</span>
            <h2>{mode.label}</h2>
            <p>{mode.hint} Modulo completo para criacao, edicao, restauracao e controle visual.</p>
          </div>
          <strong>{mode.cost} creditos</strong>
        </section>

        <nav className="aiImageModeGrid" aria-label="AI Image modes">
          {imageModes.map((item) => (
            <button className={item.key === modeKey ? 'active' : ''} type="button" onClick={() => setModeKey(item.key)} key={item.key}>
              <strong>{item.label}</strong>
              <span>{item.hint}</span>
            </button>
          ))}
        </nav>

        <section className="aiImageWorkspace">
          <form className="aiImagePanel" onSubmit={submitJob}>
            {mode.needsUpload ? (
              <div className="aiImageDropzone">
                <button type="button">Adicionar imagem</button>
                <span>PNG, JPG, WEBP ou referencia de projeto. Area pronta para upload real.</span>
              </div>
            ) : null}

            <label>
              Prompt
              <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} />
            </label>

            {mode.key !== 'background-remover' ? (
              <label>
                Prompt negativo
                <input value={negativePrompt} onChange={(event) => setNegativePrompt(event.target.value)} />
              </label>
            ) : null}

            <div className="aiImageFields">
              <label>Preset<select value={preset} onChange={(event) => setPreset(event.target.value)}>{presets.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Aspect ratio<select value={ratio} onChange={(event) => setRatio(event.target.value)}>{ratios.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Qualidade<select defaultValue="High">{quality.map((item) => <option key={item}>{item}</option>)}</select></label>
              <label>Modelo<select defaultValue="flux"><option value="flux">Flux Schnell</option><option value="gpt">GPT Image</option><option value="popiplug">PopiPlug Vision</option></select></label>
            </div>

            <ModeControls modeKey={mode.key} strength={strength} setStrength={setStrength} />

            <button className="aiImageGenerate" type="submit">Gerar com {mode.label}</button>
            <p className="aiImageStatus">{status}</p>
          </form>

          <section className="aiImagePreview">
            <div className={`aiImageCanvas ${mode.key}`}>
              <span>{mode.label}</span>
            </div>
            <div className="aiImageResultActions">
              <button type="button">Salvar nos favoritos</button>
              <button type="button">Adicionar a colecao</button>
              <button type="button">Download</button>
            </div>
          </section>

          <aside className="aiImageQueue">
            <h3>Pipeline</h3>
            {['Upload/Prompt', 'Validacao', 'Geracao', 'Revisao', 'Download'].map((step, index) => <article key={step}><span>{index + 1}</span><strong>{step}</strong><small>{index < 2 ? 'Pronto' : 'Aguardando'}</small></article>)}
          </aside>
        </section>
      </main>
    </AppShell>
  );
}
function ModeControls({ modeKey, strength, setStrength }) {
  const labels = {
    'text-to-image': ['Criatividade', 'Guidance scale'],
    'image-to-image': ['Forca de transformacao', 'Preservar composicao'],
    inpainting: ['Precisao da mascara', 'Blend de borda'],
    outpainting: ['Expansao', 'Continuidade visual'],
    'face-swap': ['Similaridade facial', 'Preservar expressao'],
    'background-remover': ['Suavizar borda', 'Exportar transparencia'],
    upscaler: ['Fator de escala', 'Reducao de ruido'],
    relight: ['Intensidade da luz', 'Direcao da luz'],
    sketch: ['Fidelidade ao traco', 'Arte final'],
    controlnet: ['Peso do controle', 'Tipo de controle']
  }[modeKey] || ['Intensidade', 'Controle'];

  return (
    <div className="aiImageControls">
      <label>{labels[0]}<input type="range" min="0" max="100" value={strength} onChange={(event) => setStrength(event.target.value)} /></label>
      <label>{labels[1]}<select defaultValue="balanced"><option value="balanced">Balanced</option><option value="strict">Strict</option><option value="creative">Creative</option></select></label>
    </div>
  );
}


