const projects = [
  ['Oferta de lancamento', 'Avatar Video', 'Pronto'],
  ['Dublagem para anuncio', 'Traduzir Video', '82%'],
  ['Produto animado', 'Imagem para Video', 'Rascunho']
];

export default function ProjectQueue() {
  return (
    <aside className="queue" id="projects">
      <div className="sectionHead compact">
        <p className="eyebrow">Fila</p>
        <h2>Projetos recentes</h2>
      </div>
      <div className="projectList">
        {projects.map((project, index) => (
          <article key={`${project[0]}-${index}`}><i /><div><b>{project[0]}</b><span>{project[1]}</span></div><em>{project[2]}</em></article>
        ))}
      </div>
    </aside>
  );
}
