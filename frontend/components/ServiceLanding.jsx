'use client';

import Link from 'next/link';
import { services, productHref } from '../lib/products';

/* Paletas espelham os 10 videos gerados em /public/video para que a cor
   da pagina e o video de fundo falem a mesma linguagem. */
const palettes = {
  violet:  { accent: '#c084fc', deep: '#12071f', mid: '#6b21a8', glow: 'rgba(168,85,247,.50)' },
  cyan:    { accent: '#67e8f9', deep: '#04202f', mid: '#0e7490', glow: 'rgba(34,211,238,.45)' },
  magenta: { accent: '#f472b6', deep: '#1d0524', mid: '#be185d', glow: 'rgba(236,72,153,.45)' },
  amber:   { accent: '#fbbf24', deep: '#1f0d05', mid: '#c2410c', glow: 'rgba(251,146,60,.42)' },
  emerald: { accent: '#34d399', deep: '#041a14', mid: '#047857', glow: 'rgba(52,211,153,.42)' },
  indigo:  { accent: '#818cf8', deep: '#0d0c22', mid: '#4338ca', glow: 'rgba(129,140,248,.48)' },
  crimson: { accent: '#fb7185', deep: '#1d0505', mid: '#b91c1c', glow: 'rgba(251,113,133,.42)' },
  gold:    { accent: '#fde047', deep: '#150a2e', mid: '#a16207', glow: 'rgba(253,224,71,.40)' },
  teal:    { accent: '#5eead4', deep: '#04211f', mid: '#0d9488', glow: 'rgba(94,234,212,.42)' },
  rose:    { accent: '#fda4af', deep: '#1d0512', mid: '#9d174d', glow: 'rgba(251,113,133,.44)' }
};

/* Conteudo proprio de cada uma das 19 paginas que antes caiam no formulario generico. */
const landings = {
  effects: {
    video: 'violet', tag: 'Templates em 1 clique',
    lead: 'Aplique efeitos de IA prontos a qualquer imagem ou video em segundos. Sem fila e sem configuracao.',
    features: [
      ['⚡', 'Efeitos instantaneos', 'Templates para tendencia, moda, anime, produto e cinema.'],
      ['🎬', 'Imagem e video', 'O mesmo efeito funciona em fotos estaticas e em clipes em movimento.'],
      ['🧩', 'Zero configuracao', 'Escolha, aplique e exporte. Ajuste fino para quem quiser ir mais longe.'],
      ['🔁', 'Sempre novos', 'Biblioteca atualizada toda semana com as tendencias do momento.']
    ],
    steps: [['Escolha um efeito', 'Navegue pela galeria filtrada por categoria.'], ['Carregue o arquivo', 'Arraste uma imagem ou video, ou cole um link publico.'], ['Gere e partilhe', 'Baixe em 4K ou publique direto na comunidade.']],
    stats: [['120+', 'efeitos ativos'], ['4K', 'qualidade maxima'], ['~8s', 'tempo medio']]
  },
  'character-swap': {
    video: 'magenta', tag: 'Novo · Video',
    lead: 'Substitua o personagem inteiro de um video mantendo cena, luz e sincronismo labial.',
    features: [
      ['🎭', 'Personagem inteiro', 'Troca completa de corpo e rosto, nao so o rosto.'],
      ['💡', 'Luz preservada', 'A IA reaplica a iluminacao original na personagem nova.'],
      ['🗣', 'Audio intacto', 'Dialogo e sincronismo labial mantidos sem regravacao.'],
      ['⏱', 'Clips longos', 'Suporta sequencias de ate 120 segundos por take.']
    ],
    steps: [['Carregue o video', 'MP4, MOV ou WEBM ate 1 GB.'], ['Marque a personagem', 'Detectamos automaticamente quem aparece em cena.'], ['Escolha o novo', 'Use um avatar da biblioteca ou carregue o seu.']],
    stats: [['120s', 'por take'], ['1 GB', 'limite de upload'], ['4K', 'exportacao']]
  },
  'ppt-pdf-to-video': {
    video: 'cyan', tag: 'Ilimitado',
    lead: 'Transforme apresentacoes PPT e PDF em videos narrados com voz de IA e transicoes suaves.',
    features: [
      ['📄', 'PPT e PDF', 'Cada pagina vira um plano do video automaticamente.'],
      ['🎙', 'Narracao IA', 'Voz natural em PT, EN, ES e FR com pausas corretas.'],
      ['🎞', 'Transicoes', 'Animacoes de corte, dissolve e zoom aplicadas sozinhas.'],
      ['📊', 'Layout seguro', 'Graficos e tabelas mantem a legibilidade no video final.']
    ],
    steps: [['Carregue o ficheiro', '.ppt, .pptx ou .pdf ate 100 MB.'], ['Revise as paginas', 'Reordene, corte ou edite a narracao de cada slide.'], ['Exporte o video', '16:9 para projecao ou 9:16 para redes sociais.']],
    stats: [['100 MB', 'por ficheiro'], ['6', 'vozes de IA'], ['16:9', 'e 9:16']]
  },
  'reference-to-video': {
    video: 'indigo', tag: 'Video',
    lead: 'Crie videos a partir de referencias visuais: moodboards, prints e fotos de produto.',
    features: [
      ['🖼', 'Multi-referencia', 'Combine ate 5 imagens na mesma geracao.'],
      ['🎨', 'Estilo fiel', 'Paleta e textura das referencias sao respeitadas.'],
      ['🧭', 'Controle de cena', 'Defina enquadramento, movimento de camera e duracao.'],
      ['🗂', 'Biblioteca', 'Guarde referencias reutilizaveis entre projetos.']
    ],
    steps: [['Suba as referencias', 'Arraste as imagens que definem o resultado.'], ['Descreva o movimento', 'Opcional: diga o que deve acontecer no clipe.'], ['Gere variants', 'Produza ate 4 alternativas e escolha a melhor.']],
    stats: [['5', 'referencias'], ['4', 'variantes'], ['4K', 'exportacao']]
  },
  'popiplug-production': {
    video: 'amber', tag: 'Producao humana',
    lead: 'Entregas de video editadas por pessoas, em escala, para marcas que precisam de constancia.',
    features: [
      ['🧑‍🎬', 'Edicao humana', 'Editores reais revisam cada entrega antes do envio.'],
      ['📦', 'Escala', 'Lotes de dezenas de videos com o mesmo padrao de qualidade.'],
      ['🎯', 'Marca segura', 'Guia de estilo aplicado em texto, ritmo e grafismo.'],
      ['📅', 'Prazo fixo', 'Calendario de entregas combinado com a sua equipa.']
    ],
    steps: [['Briefing', 'Partilhe guia de marca, exemplos e objetivos.'], ['Producao', 'Nossa equipa monta, edita e revisa os cortes.'], ['Entrega', 'Receba as versoes finais e pedidos de ajuste.']],
    stats: [['48h', 'primeira versao'], ['HD', 'e 4K'], ['PT', 'EN e ES']]
  },
  'video-enhancer': {
    video: 'emerald', tag: 'Video',
    lead: 'Aumente a resolucao, reduza ruido e restaure detalhe em clips antigos ou de baixa qualidade.',
    features: [
      ['🔍', 'Upscale ate 4K', 'Reconstrucao de textura sem aspecto plastico.'],
      ['🧹', 'Reducao de ruido', 'Limpa granulado de video gravado a pouca luz.'],
      ['🎞', 'Interpolacao', 'De 24 para 60 fps para movimento mais fluido.'],
      ['👤', 'Rostos nítidos', 'Detalhe facial prioritario em rostos pequenos.']
    ],
    steps: [['Carregue o clip', 'MP4 ou MOV ate 500 MB.'], ['Escolha o alvo', '1080p, 2K ou 4K, e taxa de frames.'], ['Gere e baixe'], ],
    stats: [['4K', 'saida maxima'], ['60', 'fps suportado'], ['500 MB', 'limite']]
  },
  'image-face-swap': {
    video: 'rose', tag: 'Novo · Imagem',
    lead: 'Troca de rosto em fotografias com qualidade de estudio para campanhas e assets de marca.',
    features: [
      ['📸', 'Estudio', 'Cor de pele e luz harmonizadas com a foto de destino.'],
      ['👥', 'Multi-rosto', 'Varias pessoas na mesma imagem, cada uma identificada.'],
      ['🎯', 'Alta fidelidade', 'Detalhe de pelos, sombras e contornos preservado.'],
      ['📦', 'Lotes', 'Processe ate 50 fotos de uma vez.']
    ],
    steps: [['Envie a origem', 'A foto com o rosto que quer usar.'], ['Envie o destino', 'A imagem onde o rosto sera aplicado.'], ['Gere o resultado'], ],
    stats: [['50', 'por lote'], ['20 MB', 'por imagem'], ['HD', 'saida']]
  },
  'image-to-image': {
    video: 'violet', tag: 'Imagem',
    lead: 'Edite, troque e transforme imagens mantendo o enquadramento original sob controle total.',
    features: [
      ['🎛', 'Controle criativo', 'Ajuste quanto da imagem original deve sobreviver.'],
      ['📎', 'Referencias', 'Combine ate 14 imagens de referencia.'],
      ['🖌', 'Mascara', 'Pinte a area que deve ser alterada e preserve o resto.'],
      ['⚡', 'Variações', 'Gere 4 alternativas em paralelo.']
    ],
    steps: [['Carregue a imagem', 'JPG, PNG ou WEBP.'], ['Descreva a mudanca', 'Ou pinte a mascara da area a editar.'], ['Escolha a variante'], ],
    stats: [['14', 'referencias'], ['4', 'variantes'], ['4K', 'saida']]
  },
  'background-change': {
    video: 'teal', tag: 'Imagem',
    lead: 'Detecte o assunto automaticamente e troque o fundo com recorte limpo em um clique.',
    features: [
      ['✂', 'Recorte automatico', 'Deteccao de assunto com bordas suaves.'],
      ['🏞', 'Fundo solido', 'Cores de marca em HEX exato.'],
      ['🌆', 'Fundo de cena', 'Ambientes realistas com sombra coerente.'],
      ['🧱', 'Template', 'Salve o fundo como template reutilizavel.']
    ],
    steps: [['Carregue a foto', 'Retratos, produtos ou cenas.'], ['Escolha o fundo', 'Cor solida, cena ou imagem sua.'], ['Baixe o PNG'], ],
    stats: [['1 clique', 'processo'], ['PNG', 'com alfa'], ['20 MB', 'limite']]
  },
  'jarvis-moderator': {
    video: 'crimson', tag: 'Imagem',
    lead: 'Automate a moderacao de conteudo e corte custos de revisao manual.',
    features: [
      ['🛡', 'Classificacao', 'Texto e imagem avaliados em 12 categorias de risco.'],
      ['⚙', 'Regras suas', 'Limiares configuraveis por categoria.'],
      ['🔗', 'Webhook', 'Receba decisoes em tempo real na sua aplicacao.'],
      ['📊', 'Relatorios', 'Painel de volume, custo e casos revistos.']
    ],
    steps: [['Conecte a API', 'Uma chave e um webhook.'], ['Defina limiares', 'O quanto de automacao versus revisao humana.'], ['Monitore'], ],
    stats: [['12', 'categorias'], ['<200ms', 'latencia'], ['99.9%', 'uptime']]
  },
  'product-background': {
    video: 'gold', tag: 'Imagem',
    lead: 'Gere fundos limpos de produto prontos para marketplaces e anuncios.',
    features: [
      ['🛍', 'Pronto para loja', 'Proporcoes e areas seguras por marketplace.'],
      ['💡', 'Sombra realista', 'Sombra de contato coerente com a superficie.'],
      ['🌈', 'Cores da marca', 'Paletas salvas aplicaveis em lote.'],
      ['📐', 'Sem distorcao', 'O produto nunca e deformado.']
    ],
    steps: [['Carregue o produto', 'Frontal e bem iluminado.'], ['Escolha o cenario', 'Estudio, superficie ou gradiente.'], ['Exporte em lote'], ],
    stats: [['1:1', '9:16 e 16:9'], ['Lote', 'ate 50'], ['4K', 'saida']]
  },
  'image-upscaler': {
    video: 'cyan', tag: 'Imagem',
    lead: 'Aumente a resolucao de imagens preservando detalhe, texto e textura de pele.',
    features: [
      ['🔍', 'Ate 8x', 'De miniatura para impressao.'],
      ['🔤', 'Texto legivel', 'Letras e logos reconstruidas com precisao.'],
      ['🧴', 'Textura de pele', 'Sem aspecto de plastico em retratos.'],
      ['🗜', 'Otimizacao', 'Compressao inteligente para web.']
    ],
    steps: [['Carregue a imagem', 'Qualquer formato comum.'], ['Escolha o fator', '2x, 4x ou 8x.'], ['Baixe o resultado'], ],
    stats: [['8x', 'fator maximo'], ['PNG', 'e JPEG'], ['40 MB', 'limite']]
  },
  'object-remover': {
    video: 'emerald', tag: 'Imagem',
    lead: 'Remova objetos, pessoas ou marcas de agua e reconstrua o fundo automaticamente.',
    features: [
      ['🖌', 'Pincel inteligente', 'Pinte o que quer apagar e a IA reconstrui.'],
      ['🧱', 'Inpainting', 'Textura, padrao e linhas continuam coerentes.'],
      ['👥', 'Multidao', 'Remova pessoas de fundos movimentados.'],
      ['↩', 'Historico', 'Volte a qualquer passo da edicao.']
    ],
    steps: [['Pinte a area', 'Marque o objeto ou pessoa.'], ['Ajuste o pincel', 'Precisao para bordas finas.'], ['Gere e compare'], ],
    stats: [['1 passo', 'pintar e gerar'], ['4K', 'saida'], ['Historico', 'completo']]
  },
  'ai-headshot': {
    video: 'magenta', tag: 'Imagem',
    lead: 'Fotos de perfil e headshots de equipa com consistencia profissional.',
    features: [
      ['💼', 'Corporativo', 'Fundo de estudio e trajes coerentes.'],
      ['👨‍👩‍👧', 'Equipas inteiras', 'Mesmo estilo para toda a equipa.'],
      ['🎯', 'Consistencia', 'Luz e enquadramento identicos em todas as fotos.'],
      ['⚡', 'Rapido', 'Resultados em minutos, nao em dias.']
    ],
    steps: [['Carregue selfies', '10 a 20 fotos suas.'], ['Escolha estilos', 'Studio, escritorio ou externo.'], ['Escolha as favoritas'], ],
    stats: [['10+', 'selfies base'], ['20+', 'estilos'], ['4K', 'impressao']]
  },
  'brand-kit-generator': {
    video: 'gold', tag: 'Negocio',
    lead: 'Gere cores, copy e visuais de campanha prontos a usar a partir da sua marca.',
    features: [
      ['🎨', 'Paleta automatica', 'Cores derivadas do logotipo com contraste verificado.'],
      ['✍', 'Copy de campanha', 'Titulos, subtitulos e CTAs em PT.'],
      ['📐', 'Templates', 'Pecas prontas para feed, story e display.'],
      ['📚', 'Guia exportavel', 'PDF e JSON para a sua equipa.']
    ],
    steps: [['Cole o logotipo', 'Ou informe o nome da marca.'], ['Defina o tom', 'Direto, tecnico, luxo ou jovem.'], ['Baixe o kit'], ],
    stats: [['1', 'guia em PDF'], ['12', 'templates'], ['A11y', 'contraste verificado']]
  },
  'voice-clone': {
    video: 'indigo', tag: 'Negocio',
    lead: 'Clone vozes para dublagem, avatar e narracao a partir de 5 segundos de amostra.',
    features: [
      ['🎙', '5 segundos', 'Amostra minima para um clone utilizavel.'],
      ['🌍', 'Multilingue', 'A mesma voz fala PT, EN, ES e FR.'],
      ['🎭', 'Controle emocional', 'Neutro, confiante, energico ou calmo.'],
      ['🔒', 'Consentimento', 'Clonagem exige verificacao de titularidade.']
    ],
    steps: [['Grave a amostra', '5 a 60 segundos de fala limpa.'], ['Verifique a titularidade', 'Processo de confirmacao obrigatorio.'], ['Gere audio'], ],
    stats: [['5s', 'amostra minima'], ['4', 'idiomas'], ['WAV', 'e MP3']]
  },
  'subtitle-generator': {
    video: 'violet', tag: 'Negocio',
    lead: 'Legendas precisas com sincronismo labial, traducao e exportacao em SRT.',
    features: [
      ['📝', 'Transcricao', 'Pontuacao correta e nomes proprios reconhecidos.'],
      ['⏱', 'Sincronismo', 'Tempo por frase ajustado ao audio.'],
      ['🌐', 'Traducao', 'Legendas em varios idiomas no mesmo projeto.'],
      ['📤', 'SRT e VTT', 'Compativel com YouTube, Vimeo e players.']
    ],
    steps: [['Carregue o video', 'Ou cole um link.'], ['Idiomas', 'Original e traducoes desejadas.'], ['Baixe o SRT'], ],
    stats: [['SRT', 'e VTT'], ['4', 'idiomas'], ['98%', 'acuracia']]
  },
  'social-clips': {
    video: 'rose', tag: 'Negocio',
    lead: 'Corte videos longos em clipes verticais curtos com legendas que prendem.',
    features: [
      ['✂', 'Cortes inteligentes', 'Detecta os momentos de maior retencao.'],
      ['📱', '9:16 nativo', 'Enquadramento automatico em pessoas e objetos.'],
      ['🔤', 'Legendas dinamicas', 'Palavras-chave destacadas em movimento.'],
      ['🎚', 'Reframing', 'Siga quem esta a falar automaticamente.']
    ],
    steps: [['Cole o video', 'Podcast, aula, entrevista.'], ['Duracao', '15s, 30s ou 60s.'], ['Baixe os clipes'], ],
    stats: [['9:16', 'vertical'], ['10', 'clipes por lote'], ['Legendas', 'incluidas']]
  },
  'campaign-studio': {
    video: 'amber', tag: 'Negocio',
    lead: 'Planeie, gere e gerencie campanhas completas de marketing com IA.',
    features: [
      ['🗓', 'Calendario', 'Visao unica de todas as pecas e prazos.'],
      ['🎯', 'Canais', 'Feed, story, e-mail, display e landing page.'],
      ['🧠', 'Roteiro', 'A mensagem adaptada a cada canal.'],
      ['📈', 'Medicao', 'Resultados por peca integrados ao painel.']
    ],
    steps: [['Defina o objetivo', 'Lancamento, promocao ou recorrencia.'], ['Gere as pecas', 'Copy e visuais para todos os canais.'], ['Publique e meça'], ],
    stats: [['6', 'canais'], ['1', 'calendario'], ['ROI', 'por peca']]
  }
};

/* Padrao por grupo para qualquer slug novo que apareca no futuro. */
const groupDefaults = {
  Video:     { video: 'cyan' },
  Image:     { video: 'magenta' },
  Business:  { video: 'gold' },
  Featured:  { video: 'violet' }
};

function resolveLanding(product) {
  const local = landings[product.slug];
  const fallbackVideo = groupDefaults[product.group]?.video || 'violet';
  const palette = palettes[local?.video || fallbackVideo];

  return {
    video: local?.video || fallbackVideo,
    palette,
    tag: local?.tag || product.group,
    lead: local?.lead || product.description,
    features: local?.features || [
      ['✨', 'Pronto a usar', product.description],
      ['⚡', 'Rapido', 'Resultado em segundos, sem instalacao.'],
      ['🎛', 'Controle total', 'Ajuste parametros avancados quando precisar.'],
      ['🔗', 'Integrado', 'Conectado com toda a suite POPIPLUG AI.']
    ],
    steps: local?.steps || [
      ['Carregue o material', 'Imagem, video ou texto.'],
      ['Configure', 'Escolha modelo, formato e qualidade.'],
      ['Gere', 'Baixe ou publique na comunidade.']
    ],
    stats: local?.stats || [['4K', 'qualidade'], ['PT', 'interface'], ['IA', 'processamento']]
  };
}

function ServiceLanding({ product }) {
  const l = resolveLanding(product);
  const { accent, deep, mid, glow } = l.palette;

  const related = services
    .filter((item) => item.group === product.group && item.slug !== product.slug)
    .slice(0, 4);

  const style = {
    '--sl-accent': accent,
    '--sl-deep': deep,
    '--sl-mid': mid,
    '--sl-glow': glow
  };

  return (
    <main className="slPage" style={style}>
      {/* Fundo em video em loop + camadas de cor */}
      <video
        className="slVideo"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        src={`/video/${l.video}.mp4`}
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="slVeil" aria-hidden="true" />
      <div className="slGrain" aria-hidden="true" />

      <section className="slHero">
        <div className="slBreadcrumb">
          <Link href="/">Início</Link>
          <i>/</i>
          <span>{product.group}</span>
          <i>/</i>
          <b>{product.name}</b>
        </div>

        <span className="slTag">{l.tag}</span>
        <h1>{product.name}</h1>
        <p className="slLead">{l.lead}</p>

        <div className="slCta">
          <Link className="slPrimary" href="/login">Comecar agora</Link>
          <Link className="slGhost" href="/pt-pt/pricing">Ver planos e creditos</Link>
        </div>

        <dl className="slStats">
          {l.stats.map(([value, label]) => (
            <div key={label}>
              <dt>{value}</dt>
              <dd>{label}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="slSection">
        <header className="slSectionHead">
          <span>O que este servico faz</span>
          <h2>Recursos principais</h2>
        </header>
        <div className="slFeatureGrid">
          {l.features.map(([icon, title, text]) => (
            <article key={title}>
              <i aria-hidden="true">{icon}</i>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="slSection slSteps">
        <header className="slSectionHead">
          <span>Como funciona</span>
          <h2>Tres passos ate o resultado</h2>
        </header>
        <ol>
          {l.steps.map(([title, text], index) => (
            <li key={title}>
              <b>{index + 1}</b>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="slSection">
        <header className="slSectionHead">
          <span>Continue explorando</span>
          <h2>Servicos relacionados</h2>
        </header>
        <div className="slRelated">
          {related.map((item) => (
            <Link href={productHref(item.slug)} key={item.slug}>
              <strong>{item.name}</strong>
              <p>{item.description}</p>
              <em>Abrir &rarr;</em>
            </Link>
          ))}
        </div>
      </section>

      <section className="slFinalCta">
        <h2>Pronto para criar com {product.name}?</h2>
        <p>Entre e comece em menos de um minuto. Sem instalacao.</p>
        <div className="slCta">
          <Link className="slPrimary" href="/login">Abrir {product.name}</Link>
          <Link className="slGhost" href="/">Ver todos os servicos</Link>
        </div>
      </section>
    </main>
  );
}

export default ServiceLanding;
