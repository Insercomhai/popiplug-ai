'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import CommunityMasonry from './CommunityMasonry';

const pageData = {
  image: {
    label: 'Imagem IA',
    title: 'Crie imagens, produtos, thumbnails e personagens consistentes.',
    description: 'Flux, GPT Image, image-to-image, produto e gerador visual para campanhas.',
    tools: ['Text-to-Image', 'Image-to-Image', 'Product Photo', 'Logo Generator', 'Background Remover', 'Upscaler']
  },
  video: {
    label: 'Video IA',
    title: 'Transforme prompts e imagens em vídeos prontos para publicar.',
    description: 'Kling, Wan, Veo, PixVerse, image-to-video, text-to-video e motion control.',
    tools: ['Image-to-Video', 'Text-to-Video', 'Video-to-Video', 'Trailer Generator', 'Camera Motion', 'Video Upscaler']
  },
  avatar: {
    label: 'Avatar IA',
    title: 'Avatares para vendas, atendimento, aulas e conteúdo social.',
    description: 'Talking photo, talking avatar, streaming avatar e presenter AI.',
    tools: ['Talking Avatar', 'Talking Photo', 'Streaming Avatar', 'Sales Avatar', 'AI Presenter', 'Virtual Influencer']
  },
  models: {
    label: 'Modelos IA',
    title: 'Gerencie os modelos disponíveis para cada ferramenta.',
    description: 'Catálogo preparado para Flux, Kling, Wan, Replicate e integrações futuras.',
    tools: ['Flux Schnell', 'Kling Video', 'Wan Video', 'OpenAI', 'Veo', 'PixVerse']
  }
};

export default function AppSectionPage({ type }) {
  const data = pageData[type] || pageData.image;

  return (
    <div className="appPage">
      <motion.section className="appFeatureHero" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
        <span>{data.label}</span>
        <h2>{data.title}</h2>
        <p>{data.description}</p>
        <div>
          <Link href="/app/vip">Ativar VIP</Link>
          <button type="button">Novo projeto</button>
        </div>
      </motion.section>

      <section className="appToolMatrix">
        {data.tools.map((tool, index) => (
          <motion.article className="appToolTile" key={tool} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.04 }}>
            <span>{String(index + 1).padStart(2, '0')}</span>
            <strong>{tool}</strong>
            <p>Fila de job, créditos e histórico preparados para produção.</p>
            <button type="button">Abrir</button>
          </motion.article>
        ))}
      </section>

      <CommunityMasonry compact />
    </div>
  );
}
