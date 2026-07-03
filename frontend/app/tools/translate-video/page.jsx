import Sidebar from '../../../components/Sidebar';
import UploadBox from '../../../components/UploadBox';
import { tools } from '../../../lib/tools';

export default function ToolPage({ params }) {
  const tool = tools.find((item) => item.slug === 'translate-video') || tools[0];
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <header className="topbar"><div><p className="eyebrow">Ferramenta IA</p><h1>{tool.name}</h1><p>{tool.description}</p></div></header>
        <section className="workspace single">
          <form className="creator">
            <UploadBox />
            <label>Nome do projeto<input defaultValue={`${tool.name} POPIPLUG`} /></label>
            <label>Roteiro ou instrucao<textarea defaultValue={tool.description} /></label>
            <div className="twoCol">
              <label>Voz<select defaultValue="Portugues BR - Natural"><option>Portugues BR - Natural</option><option>Portugues BR - Comercial</option><option>Ingles - Energetico</option></select></label>
              <label>Formato<select defaultValue="Vertical 9:16"><option>Vertical 9:16</option><option>Quadrado 1:1</option><option>Horizontal 16:9</option></select></label>
            </div>
            <button className="primary wide" type="button">Enviar para render</button>
          </form>
        </section>
      </main>
    </div>
  );
}
