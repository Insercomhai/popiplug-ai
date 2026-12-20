const modelCards = [
  { name: 'Popiplug Realistic', tag: 'Imagem IA', tone: 'art1' },
  { name: 'Flux Schnell', tag: 'Rapido', tone: 'art2' },
  { name: 'GPT Image', tag: 'Detalhe', tone: 'art3' },
  { name: 'Produto Studio', tag: 'E-commerce', tone: 'art4' },
  { name: 'Avatar Concept', tag: 'Personagem', tone: 'art5' },
  { name: 'Logo Neon', tag: 'Marca', tone: 'art6' }
];

const gallery = [
  ['Portrait editorial', 'Flux', 'tall art1'],
  ['Sneaker campaign', 'Produto', 'art2'],
  ['Anime city', 'Popiplug', 'tall art3'],
  ['Luxury bottle', 'Ads', 'art4'],
  ['Food commercial', 'Studio', 'art5'],
  ['Cyber fashion', 'Imagem IA', 'tall art6'],
  ['Logo chrome', 'Brand', 'art7'],
  ['Room design', 'Interior', 'art8'],
  ['Character sheet', 'Consistencia', 'tall art9'],
  ['Social thumbnail', 'Creator', 'art10'],
  ['Nature fantasy', 'Concept', 'tall art11'],
  ['Product packshot', 'Commerce', 'art12']
];

const categories = ['Tudo', 'Retrato', 'Produto', 'Logo', 'Anime', 'Moda', 'Arquitetura', 'Marketing', 'Personagem'];

export const metadata = {
  title: 'Criar imagem | POPIPLUG AI'
};

export default function AppImagePage() {
  return (
    <div className="imageStudioPage">
      <section className="imageStudioToolbar">
        <div>
          <span className="appEyebrow">POPIPLUG IMAGE STUDIO</span>
          <h2>Criar imagem</h2>
          <p>Gere imagens, produtos, thumbnails e personagens com modelos de IA em uma tela profissional.</p>
        </div>
        <div className="imageStudioModes" aria-label="Modos de criacao">
          <button className="active" type="button">Texto para imagem</button>
          <button type="button">Imagem para imagem</button>
          <button type="button">Produto</button>
        </div>
      </section>

      <section className="imageStudioGrid">
        <aside className="imageCreatePanel">
          <div className="imageUploadPreview">
            <button type="button">+ Add reference</button>
            <span>Arraste imagem, logo ou produto para combinar referencias.</span>
          </div>

          <label>
            Prompt
            <textarea defaultValue="Retrato cinematografico de uma criadora futurista em luz neon roxa, fundo premium, alto detalhe, composicao editorial." />
          </label>

          <div className="imagePromptActions">
            <button type="button">AI Prompt</button>
            <span>138 / 15000</span>
          </div>

          <label>
            Modelo
            <select defaultValue="flux">
              <option value="flux">Flux Schnell</option>
              <option value="gpt">GPT Image</option>
              <option value="product">Popiplug Product</option>
            </select>
          </label>

          <div className="imageOptionGrid">
            <button type="button">4 imagens</button>
            <button type="button">1:1</button>
            <button type="button">4K</button>
            <button type="button">Light: none</button>
          </div>

          <div className="imageUnlimited">
            <span>Unlimited Mode</span>
            <i>Pro</i>
            <b />
          </div>

          <button className="imageGenerateBtn" type="button">Gerar imagem</button>
        </aside>

        <main className="imageStudioMain">
          <div className="imageModelStrip">
            {modelCards.map((card) => (
              <article className={`imageModelCard ${card.tone}`} key={card.name}>
                <span>{card.tag}</span>
                <strong>{card.name}</strong>
              </article>
            ))}
          </div>

          <div className="imageCategoryRow">
            {categories.map((item, index) => (
              <button className={index === 0 ? 'active' : ''} type="button" key={item}>{item}</button>
            ))}
          </div>

          <div className="imageGallery">
            {gallery.map(([title, model, tone]) => (
              <article className={`imageGalleryCard ${tone}`} key={title}>
                <div className="imageGalleryArt">
                  <span />
                  <span />
                </div>
                <div className="imageGalleryOverlay">
                  <strong>{title}</strong>
                  <small>{model}</small>
                  <button type="button">Criar</button>
                </div>
              </article>
            ))}
          </div>
        </main>

        <aside className="imageResultPanel">
          <div className="imageResultEmpty">
            <div />
            <strong>Suas criacoes aparecem aqui</strong>
            <p>Ao gerar uma imagem, o resultado sera salvo na biblioteca e no historico do projeto.</p>
            <button type="button">Biblioteca de resultados</button>
          </div>

          <div className="imageSettingsBox">
            <h3>Configuracoes</h3>
            <label>
              Estilo
              <select defaultValue="cinematic">
                <option value="cinematic">Cinematic</option>
                <option value="photo">Foto realista</option>
                <option value="commerce">Produto premium</option>
              </select>
            </label>
            <label>
              Seed
              <input defaultValue="Auto" />
            </label>
            <label>
              Prompt negativo
              <input placeholder="blur, low quality, watermark" />
            </label>
          </div>
        </aside>
      </section>
    </div>
  );
}
