POPIPLUG AI - Estrutura Definitiva

Destino no Windows Server:
  C:\apps\popiplug-ai

Dominio principal:
  popiplug.com

Subdominios oficiais:

| Host | Uso |
| --- | --- |
| popiplug.com | Site publico principal |
| www.popiplug.com | Alias do site publico |
| ai.popiplug.com | Aplicacao frontend PopiPlug AI |
| api.popiplug.com | API backend Express |
| auth.popiplug.com | Autenticacao |
| account.popiplug.com | Conta do usuario |
| studio.popiplug.com | Studio/workspace |
| image.popiplug.com | Ferramentas de imagem |
| video.popiplug.com | Ferramentas de video |
| gallery.popiplug.com | Galeria/comunidade |
| marketplace.popiplug.com | Marketplace |
| admin.popiplug.com | Administracao |
| developers.popiplug.com | Portal de desenvolvedores |
| docs.popiplug.com | Documentacao |
| status.popiplug.com | Status da plataforma |
| cdn.popiplug.com | CDN publico |
| storage.popiplug.com | Storage/arquivos publicados |
| upload.popiplug.com | Uploads |
| billing.popiplug.com | Billing |
| plans.popiplug.com | Planos e precos |
| support.popiplug.com | Suporte |
| help.popiplug.com | Central de ajuda |

Subir o projeto:
  cd C:\apps\popiplug-ai
  copy .env.example .env
  notepad .env
  docker compose up -d --build --force-recreate

Comandos de teste:
  docker compose up -d --build --force-recreate
  docker compose ps
  docker logs popiplug-frontend --tail 100
  docker logs popiplug-backend --tail 100

URLs de teste oficiais:
  https://ai.popiplug.com
  https://api.popiplug.com/api/health

Arquitetura:
  Nginx Proxy Manager existente -> entrada HTTP/HTTPS publica
  frontend   -> Next.js na porta interna 3000
  backend    -> API Express na porta interna 4000
  postgres   -> banco de dados
  redis      -> fila/cache para jobs de render
  storage    -> uploads, renders e arquivos temporarios

Importante:
  O projeto PopiPlug AI nao publica portas 80 ou 443.
  O compose tambem nao sobe um nginx publico proprio.
  As portas publicas 80, 81 e 443 permanecem sob controle do Nginx Proxy Manager existente.

Nginx Proxy Manager:

ai.popiplug.com:
  Forward Hostname/IP: popiplug-frontend
  Forward Port: 3000
  Scheme: http
  SSL: ativar Let's Encrypt

api.popiplug.com:
  Forward Hostname/IP: popiplug-backend
  Forward Port: 4000
  Scheme: http
  SSL: ativar Let's Encrypt

CORS oficial do backend:
  https://ai.popiplug.com
  https://popiplug.com
  https://www.popiplug.com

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
  1. Trocar todos os placeholders no .env por valores reais.
  2. Nao commitar .env.
  3. Configurar os hosts no Nginx Proxy Manager existente.
  4. Configurar DNS dos subdominios para o servidor.
  5. Rodar primeira migration do Prisma quando o schema estiver fechado.
  6. Conectar auth, pagamentos e provedores de IA reais.

Comandos uteis:
  docker compose ps
  docker compose logs -f frontend
  docker compose logs -f backend
  docker compose down
  docker compose up -d --build --force-recreate
