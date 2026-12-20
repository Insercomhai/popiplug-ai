POPIPLUG AI - Estrutura Definitiva

Destino no Windows Server:
  C:\apps\popiplug-ai

Subir o projeto:
  cd C:\apps\popiplug-ai
  copy .env.example .env
  notepad .env
  docker compose up -d --build

URLs de teste:
  https://ai.popiplug.com
  https://ai.popiplug.com/api/health

Arquitetura:
  nginx      -> entrada HTTP e proxy reverso
  frontend   -> Next.js na porta interna 3000
  backend    -> API Express na porta interna 4000
  postgres   -> banco de dados
  redis      -> fila/cache para jobs de render
  storage    -> uploads, renders e arquivos temporarios

Rotas principais:
  /                  -> frontend Next.js
  /dashboard          -> painel
  /tools/avatar-video -> ferramenta Avatar Video
  /api/health         -> saude real do backend
  /api/upload         -> upload de arquivos
  /api/jobs           -> criacao/listagem de jobs
  /api/render         -> fila de render
  /api/billing/plans  -> planos

Antes de producao:
  1. Trocar senhas no .env
  2. Configurar dominio no nginx/default.conf
  3. Configurar HTTPS no proxy externo ou adicionar Certbot/Traefik
  4. Rodar primeira migration do Prisma quando o schema estiver fechado
  5. Conectar auth, pagamentos e provedor de IA real

Comandos uteis:
  docker compose ps
  docker compose logs -f nginx
  docker compose logs -f frontend
  docker compose logs -f backend
  docker compose down
  docker compose up -d --build
