'use client';

import Link from 'next/link';

const quickTools = [
  { title: 'Geracao de imagens', copy: 'Descreva, refine e crie imagens com modelos criativos.', href: '/app/image', icon: '✦', tone: 'udashBlue' },
  { title: 'Geracao de videos', copy: 'Video IA, camera motion e cenas prontas para publicar.', href: '/app/video', icon: '▶', tone: 'udashGold' },
  { title: 'Personagens IA', copy: 'Avatares, apresentadores e personagens consistentes.', href: '/app/avatar', icon: '◈', tone: 'udashViolet' }
];

const recentItems = ['Elena', 'Fashion', 'Digital', 'Popi', 'Neon'];

const leaders = [
  { name: 'Seedance 2.0', rating: '4.7', caption: 'Video cinematico com movimento suave', tone: 'leaderOne' },
  { name: 'GPT Image 2', rating: '4.5', caption: 'Controle absoluto para imagem premium', tone: 'leaderTwo' },
  { name: 'Kling 3.0', rating: '4.5', caption: 'Cenas realistas para criadores avancados', tone: 'leaderThree' },
  { name: 'Transmissao de Avatar', rating: '4.6', caption: 'Avatar ao vivo com voz e texto', tone: 'leaderFour' },
  { name: 'PopiPlug CLI', rating: '4.6', caption: 'Automacao criativa para equipes', tone: 'leaderFive' }
];

const contests = [
  { title: 'Participe na previsao da Copa...', copy: 'Crie campanhas esportivas com energia de transmissao.', tone: 'contestGreen' },
  { title: 'Obtenha suas Criacoes oficialmente...', copy: 'Transforme ideias em posters, anuncios e conteudo social.', tone: 'contestWarm' },
  { title: 'Projeto de Imagens Epicas', copy: 'Explore luz, clima e composicao cinematografica.', tone: 'contestStorm' },
  { title: 'Questoes da semana', copy: 'Novos desafios para testar modelos e estilos.', tone: 'contestPurple' }
];

const tags = ['GPT Image 2', 'Seedance2.0', 'anime', 'realismo', 'jogando', 'retratos em quadrinhos', 'beleza', 'paisagem', 'quadrinhos', 'ficcao'];

const feedCards = [
  ['Noite urbana cinematica', 'Luzes intensas e composicao editorial.', 'Nevrima', 'feedA', 'tall'],
  ['Dupla em estilo anime', 'Personagens consistentes para narrativa visual.', 'Ryu High', 'feedB', ''],
  ['Retrato de despedida', 'Um close elegante com atmosfera suave.', 'Stary Wolf', 'feedC', 'tall'],
  ['Festival futurista', 'Cores vibrantes e acabamento de poster.', 'Vim Vin Vu', 'feedD', ''],
  ['Cena lunar dramatica', 'Contraste, escala e fantasia visual.', 'MTC', 'feedE', 'tall'],
  ['Momento silencioso', 'Duas pessoas em uma sala iluminada.', 'Smile Miry', 'feedF', ''],
  ['Viagem ao entardecer', 'Estrada, horizonte e luz dourada.', 'Nevrima', 'feedG', ''],
  ['Stranger at the Gate', 'Suspense, neblina e enquadramento vertical.', 'Kyrie In Dark', 'feedH', 'tall'],
  ['Navio dourado', 'Arquitetura luminosa sob ceu noturno.', 'PopiPlug Lab', 'feedI', ''],
  ['Manga Noir', 'Ilustracao preto e branco com textura fina.', 'Isera', 'feedJ', 'tall'],
  ['Correndo pela chuva', 'Cena urbana com movimento e reflexos.', 'MTC', 'feedK', 'tall'],
  ['Heroi de fantasia', 'Traje detalhado e energia epica.', 'Smile Miry', 'feedL', ''],
  ['Flamenco apaixonado', 'Danca, arquitetura e dourado solar.', 'Nevrima', 'feedM', ''],
  ['Experimento cosmico', 'Personagem segurando uma esfera galactica.', 'Kyrie Fuji', 'feedN', 'tall'],
  ['Retrato escolar', 'Moda clara com fundo de cidade.', 'tochi-sky', 'feedO', ''],
  ['Fusao elemental', 'Poster com fogo, gelo e luz neon.', 'lossi-sky', 'feedP', ''],
  ['Cruzeiro noturno', 'A agua reflete a lua e a cidade.', 'youang', 'feedQ', ''],
  ['The Escape Button', 'Historia curta com clima de suspense.', 'Oizy', 'feedR', 'tall'],
  ['Golden hour', 'Caminhada no centro com luz baixa.', 'Smile Miry', 'feedS', ''],
  ['Retrato editorial', 'Beleza, sombra e composicao de revista.', 'Luna', 'feedT', 'tall'],
  ['Cinema de rua', 'Frame urbano para campanha social.', 'Popi Creator', 'feedU', ''],
  ['Palacio congelado', 'Brilho branco e fantasia delicada.', 'Nori', 'feedV', 'tall'],
  ['Noite das lanternas', 'Vermelho intenso e profundidade visual.', 'Aiko', 'feedW', ''],
  ['Cavaleiro do deserto', 'Cena de aventura em formato vertical.', 'Orion', 'feedX', 'tall']
];

export default function AppDashboardPage() {
  return (
    <main className="userHomeExact">
      <section className="userHomeTop">
        <div className="userQuickGrid">
          {quickTools.map((tool) => (
            <Link href={tool.href} className={`userQuickTile ${tool.tone}`} key={tool.title}>
              <div>
                <strong>{tool.title}</strong>
                <p>{tool.copy}</p>
              </div>
              <span>{tool.icon}</span>
            </Link>
          ))}
        </div>
        <aside className="recentPanel">
          <div>
            <strong>Usado recentemente</strong>
            <Link href="/app/library">Ver tudo</Link>
          </div>
          <div className="recentStrip">
            {recentItems.map((item, index) => (
              <span className={`recentThumb recent${index + 1}`} key={item}>{item}</span>
            ))}
          </div>
        </aside>
      </section>

      <section className="userDashSection">
        <div className="userDashTitle">
          <h2>Comunidade Tudo-em-Um de Criacao de IA ✨</h2>
          <Link href="/app/community">Mais</Link>
        </div>
        <div className="leaderExactRail">
          {leaders.map((item) => (
            <Link href="/app/community" className={`leaderExactCard ${item.tone}`} key={item.name}>
              <span className="leaderPill">Popular</span>
              <div className="leaderGlow" />
              <strong>{item.name}</strong>
              <p>{item.caption}</p>
              <small>★ {item.rating}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="userDashSection">
        <div className="userDashTitle">
          <h2>Concurso de Criatividade 🏆</h2>
          <Link href="/app/community">Mais</Link>
        </div>
        <div className="contestExactRail">
          {contests.map((item) => (
            <article className={`contestExactCard ${item.tone}`} key={item.title}>
              <i />
              <strong>{item.title}</strong>
              <p>{item.copy}</p>
            </article>
          ))}
        </div>
      </section>

      <nav className="exactTagRail" aria-label="Filtros da comunidade">
        {tags.map((tag) => <button type="button" key={tag}>{tag}</button>)}
      </nav>

      <section className="exactMasonryFeed" aria-label="Feed da comunidade POPIPLUG AI">
        {feedCards.map(([title, copy, author, tone, size]) => (
          <article className={`exactFeedCard ${tone} ${size}`} key={`${title}-${tone}`}>
            <div className="exactFeedImage">
              <span />
              <b />
            </div>
            <div className="exactFeedInfo">
              <h3>{title}</h3>
              <p>{copy}</p>
              <div>
                <span className="authorDot" />
                <small>{author}</small>
                <em>♡ {Math.floor(80 + title.length * 7)}</em>
              </div>
            </div>
          </article>
        ))}
      </section>

      <footer className="exactDashboardFooter">
        <span>© 2026 PopiPlug AI</span>
        <Link href="/terms">Termos</Link>
        <Link href="/privacy">Politica de Privacidade</Link>
      </footer>
    </main>
  );
}

