/* Catalogo de servios referenciados em C:\app\popiplug-ai\index.popiplug.html
   que ainda nao existiam no projeto. Conteudo real extraido do markup.
   Nada foi apagado: este catalogo apenas acrescenta as rotas em falta. */

export const aiTools = [
  { slug: 'ai_erase', name: 'AI Eraser', tone: 'violet', group: 'Imagem', description: 'Remova objetos, pessoas e marcas de qualquer imagem em um clique.', prompt: 'Remova o objeto indesejado da foto e reconstrua o fundo com luz coerente.' },
  { slug: 'ai-face-swap', name: 'Image Face Swap', tone: 'blue', group: 'Imagem', description: 'Troca de rosto com qualidade de estudio para fotos e videos.', prompt: 'Troque o rosto preservando a iluminacao, a textura de pele e a angulacao original.', alt: 'Video Face Swap' },
  { slug: 'ai-filter', name: 'AI Filters', tone: 'magenta', group: 'Imagem', description: 'Filtros creative one-click para fotos e videos.', prompt: 'Aplique um filtro cinematografico com tons frios e grão sutil.' },
  { slug: 'image-upscaler', name: 'AI Image Upscaler', tone: 'amber', group: 'Imagem', description: 'Amplie imagens mantendo nitidez, textura e detalhe real.', prompt: 'Amplie 4x preservando fios de cabelo, textura de tecido e bordas limpas.' },
  { slug: 'motion-control', name: 'Motion Control', tone: 'emerald', group: 'Video', description: 'Guie o movimento da camera usando uma referencia de trajetoria.', prompt: 'Camera em arco lento ao redor do produto, foco travado no sujeito.' },
  { slug: 'remove-background', name: 'Background Remover', tone: 'indigo', group: 'Imagem', description: 'Recorte de fundo com bordas limpas ate em cabelos e veus.', prompt: 'Remova o fundo e deixe a borda limpa em torno do cabelo.' }
];

export const createPages = [
  { slug: 'image', name: 'AI Image Generator', tone: 'violet', tag: 'Create Image', description: 'Gere imagens profissionais a partir de texto ou referencia.', prompt: 'Retrato editorial em luz de janela, lente 85mm, textura de pele realista, fundo desfocado.' },
  { slug: 'video', name: 'AI Video Generator', tone: 'blue', tag: 'Make Videos', description: 'Transforme palavras e imagens em videos com movimento cinematografico.', prompt: 'Camera orbit lenta, movimento natural, iluminacao cinematografica, 5 segundos.' },
  { slug: 'element', name: 'Reference to Video', tone: 'emerald', tag: 'Create Video', description: 'Crie video a partir de referencias visuais e elementos de cena.', prompt: 'Anime a referencia preservando a composicao e acrescentando movimento suave.' },
  { slug: 'lipsync', name: 'AI Lip Sync', tone: 'magenta', tag: 'Create Video', description: 'Sincronize labios com precisao em qualquer idioma.', prompt: 'Sincronize os labios com a nova faixa de audio em portugues, preservando a expressao.' }
];

export const createEffects = [
  { id: 'cv3r9t5e878c73clmnf0', name: 'AI Hug Effect', tone: 'magenta', description: 'Recrie a cena classica do abraco com movimento natural.' },
  { id: 'd3obdgde878c73as2v4g', name: 'Dolly Zoom Generator', tone: 'indigo', description: 'Efeito dolly zoom dramatico aplicado a qualquer clip.' },
  { id: 'd4mos6le878c738th6a0', name: 'Train Rush', tone: 'amber', description: 'Cena de trem em alta velocidade com motion blur controlado.' }
];

export const createImageModels = [
  { id: 'd7h08hte878c738qgpdg', name: 'GPT Image 2', tone: 'gray' },
  { id: 'd9750vde878c73ae7heg', name: 'Seedream 5.0 Pro', tone: 'violet' },
  { id: 'db3jua5e878c73ccv6c0', name: 'Nano Banana 2.1', tone: 'gold' },
  { id: 'dbmkn8de878c73dupjsg', name: 'Nano Banana 2.1', tone: 'cyan' }
];

export const createVideoModels = [
  { id: 'd9m0i9de878c73bkhjj0', name: 'MiniMax H3', tone: 'blue' },
  { id: 'd9qp70le878c73bt3hd0', name: 'Seedance 2.5', tone: 'violet' },
  { id: 'd9qp90le878c73btcolg', name: 'Seedance 2.5', tone: 'indigo' },
  { id: 'da6mnhte878c73b43pj0', name: 'Wan 3.0', tone: 'cyan' },
  { id: 'dbdqdsde878c73ce6910', name: 'Kling 4.0', tone: 'emerald' }
];

export const modelDetails = [
  { id: 'd4jsvple878c73fed10g', name: 'Flux AI', kind: 'Imagem' },
  { id: 'd9m0i9de878c73bkhjj0', name: 'MiniMax', kind: 'Video' },
  { id: 'd9qp70le878c73bt3hd0', name: 'Seedance', kind: 'Video' },
  { id: '0e21cbf906b5b39c2f9863f4b9ff059edbd0b399', name: 'Nano Banana', kind: 'Imagem' },
  { id: 'a70a84e9d3d22231b49c7861dsora2video', name: 'Sora', kind: 'Video' },
  { id: 'db8u83le878c73cndd4g', name: 'Krea', kind: 'Imagem' },
  { id: 'db3jua5e878c73ccv6c0', name: 'Nano Banana', kind: 'Imagem' },
  { id: 'dbdqdsde878c73ce6910', name: 'Kling AI', kind: 'Video' },
  { id: 'd50iqete878c73eq8bgg', name: 'Seedance', kind: 'Video' },
  { id: 'da6mnhte878c73b43pj0', name: 'Wan AI', kind: 'Video' },
  { id: 'd7bppa5e878c73cp704g', name: 'Pixverse', kind: 'Video' },
  { id: '40217d3a4243c870589707a95fe35666', name: 'Qwen Image', kind: 'Imagem' },
  { id: 'd4o2nhle878c73ef7nq0', name: 'Kling AI', kind: 'Video' },
  { id: 'd4t6pkle878c73cpsif0', name: 'Wan AI', kind: 'Video' },
  { id: 'd4pbgg5e878c73fengf0', name: 'Seedream', kind: 'Imagem' },
  { id: 'dagftjte878c73ammme0', name: 'GPT', kind: 'Imagem' },
  { id: 'a70a84e9d3d22231b49c7861d31231video', name: 'Veo', kind: 'Video' }
];

export const workflowApps = [
  { id: 'crh9t3le878c73bbr6m0', name: 'AI Wink Filter', tone: 'magenta', category: 'Efeito' },
  { id: 'd017fv5e878c738ltm1g', name: 'AI Image Editor', tone: 'violet', category: 'Editor' },
  { id: 'd2na9rle878c73au5pkg', name: 'Nano Banana Figure AI Generator', tone: 'gold', category: 'Imagem' },
  { id: 'd34fflde878c73alr5m0', name: 'Polaroid Photo Effect', tone: 'amber', category: 'Efeito' },
  { id: 'd3l01tte878c73fuup5g', name: 'Bullet Time Effect', tone: 'indigo', category: 'Efeito' },
  { id: 'd49gv9le878c7396necg', name: 'AI Snow Filter', tone: 'blue', category: 'Efeito' },
  { id: 'd4kl4vte878c738i5vvg', name: 'Film Set Effects', tone: 'crimson', category: 'Efeito' },
  { id: 'd4mjante878c73dhvl60', name: 'AI Sway Dance', tone: 'emerald', category: 'Video' },
  { id: 'd556rg5e878c73d13ncg', name: 'Bust Down Filter', tone: 'cyan', category: 'Efeito' },
  { id: 'd5ecfqle878c7396o04g', name: 'AI Baby Dance', tone: 'gold', category: 'Video' },
  { id: 'd5f3o75e878c7399tub0', name: 'Motion Control', tone: 'emerald', category: 'Video' }
];

export const appTemplates = [
  { id: 'cvgh5rte878c73bsv0o0', name: 'Captivating Dance', tone: 'magenta' },
  { id: 'd2rc135e878c73dpvvmg', name: 'Face Dance Effect', tone: 'violet' },
  { id: 'd3aeq05e878c73cuhq10', name: 'Glitch Video Effect', tone: 'indigo' },
  { id: 'd3l01tte878c73fuup5g', name: 'Bullet Time Effect', tone: 'blue' },
  { id: 'd4fgv9le878c73bq50qg', name: '30-Second Long Video', tone: 'cyan' },
  { id: 'd5u1q3le878c738fgdi0', name: 'Multi-Angle Camera Movement Video', tone: 'emerald' },
  { id: 'd8h98ule878c73e5pns0', name: 'Dress Up Game', tone: 'gold' },
  { id: 'd8l41rde878c73e30rfg', name: 'Character Scene Studio', tone: 'amber' },
  { id: 'd8tnpple878c73cgsmmg', name: 'Multi-Character Remix', tone: 'crimson' },
  { id: 'd96auh5e878c7392n35g', name: 'K-Pop Idol Ending Fairy', tone: 'magenta' },
  { id: 'd9vf6lde878c73aj7ceg', name: 'popiplug AI APP Multi-Character Scene Remix', tone: 'violet' },
  { id: 'da0jsote878c738aat2g', name: 'Mia x Image to Video Remix', tone: 'blue' },
  { id: 'da3tq95e878c738iboig', name: 'lingdonglai Daredevil Water Challenge Remix', tone: 'cyan' },
  { id: 'da4o60le878c738li680', name: 'Video Element Editor Remix', tone: 'indigo' },
  { id: 'da61nl5e878c73e3n350', name: 'Motion Reference Remix', tone: 'emerald' },
  { id: 'da648jle878c73b6ev4g', name: 'YUXINN Turn Me Into a Game Remix', tone: 'gold' },
  { id: 'da65iq5e878c738vvf20', name: 'YUXINN Repair Gone Wrong Remix', tone: 'crimson' },
  { id: 'da6hk2de878c73e5klq0', name: 'Survival Horror Loading Remix', tone: 'violet' },
  { id: 'da6nch5e878c73e6agcg', name: 'zoey liang Spiderman Parkour Remix', tone: 'blue' },
  { id: 'da6q1bde878c73b94po0', name: 'AIGCW Freeze Frame Effect Remix', tone: 'cyan' },
  { id: 'da6qdn5e878c73b96m3g', name: 'AIGCW Product Hype Video Remix', tone: 'amber' },
  { id: 'da7bhcle878c73bb752g', name: 'lingdonglai Live Doodle Magic Remix', tone: 'emerald' }
];

export const postIds = [
  'd11h10de878c7390n9p0',
  'd79fgtte878c7382766g',
  'd7oqn3de878c73bfac20',
  'd8dohbde878c73bhb820',
  'd8q8iq5e878c73ckj9pg',
  'd8vgg95e878c73931e50',
  'd964365e878c73b4jgo0',
  'd964bj5e878c73953uvg'
];

export const agentsPage = {
  name: 'Agent Beta',
  description: 'Agentes de IA que executam tarefas de criacao, edicao e publicacao em cadeia.',
  prompt: 'Crie um agente que produza imagem, video e legendas para uma campanha de produto.'
};

export function findBy(list, key, value) {
  return list.find((item) => item[key] === value) || null;
}

export function titleFromId(list, id, fallback) {
  const hit = list.find((item) => item.id === id);
  return hit ? hit.name : fallback;
}
