# Sinaliza

**Zeladoria urbana colaborativa para municípios de pequeno e médio porte.**

PWA em que o cidadão relata problemas urbanos (buracos, iluminação, lixo, acessibilidade, focos de dengue…) **sem login e sem dados pessoais**, acompanha a solução por um protocolo anônimo e valida o conserto. O gestor público prioriza com um mapa de calor e uma fila de prioridade transparente.

> Hackathon Individual IFPI — Cidades Inteligentes · Autor: Hiago Medeiros Correia

## Funcionalidades

### Cidadão (acesso livre, sem login)

| Código | Funcionalidade |
| :--- | :--- |
| RF01 | Registro guiado em 4 passos, com barra de progresso e botões ≥ 48px na zona do polegar |
| RF02 | Categorias com ícone + palavra + cor |
| RF03 | Fotos guiadas (de longe e de perto), câmera ou galeria, comprimidas no aparelho |
| RF04 | GPS com pino confirmável e geofencing dos municípios atendidos, ou escolha manual |
| RF05 | Descrição opcional por voz (Web Speech API, quando suportada) |
| RF06 | Offline-first: sem internet o relato fica no aparelho e é enviado sozinho depois |
| RF07 | Aviso amigável de relato parecido a até 30 m e apoio "Também vi isso" em 1 toque |
| RF08 | Protocolo anônimo (`SNZ-XXXX-XXXX`) e compartilhamento via WhatsApp |
| RF09 | Mapa público com agrupamento de pinos, filtros e busca por protocolo |
| RF10 | Validação comunitária do fechamento com fotos Antes e Depois |

### Gestor (painel autenticado)

| Código | Funcionalidade |
| :--- | :--- |
| RF11 | Mapa de calor ponderado por confirmações, pinos por prioridade e filtros combinados |
| RF12 | Fila ordenada por `(confirmações × dias em aberto) + bônus dengue + peso de equidade`, com o cálculo à mostra |
| RF13 | Mudança de status restrita ao gestor; "Resolvido" exige foto do local corrigido |

## Stack (custo zero)

| Camada | Tecnologia |
| :--- | :--- |
| Linguagem | TypeScript |
| Interface / build | React 19 + Vite + Tailwind CSS 4 |
| Design | Material 3 Expressive: cores geradas com `@material/material-color-utilities` (spec 2025), Roboto local, ícones Material Symbols |
| PWA / offline | `vite-plugin-pwa` (Workbox) + IndexedDB |
| Mapas | Leaflet + `leaflet.markercluster` + `leaflet.heat`, tiles OpenStreetMap |
| Backend | Supabase (Postgres + PostGIS + Storage + RLS + Auth) |
| Testes | Vitest |
| Hospedagem | Netlify ou Cloudflare Pages |

## Como rodar localmente

Requisitos: Node.js 24+.

```bash
npm install
npm run dev
```

Sem configurar nada, o app abre em **modo demonstração**: os dados ficam no IndexedDB do próprio navegador, com relatos de exemplo em Piripiri – PI, e o painel do gestor (`/gestor`) entra sem senha.

| Comando | O que faz |
| :--- | :--- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Checagem de tipos + build de produção com service worker |
| `npm run preview` | Serve o build localmente |
| `npm run test:e2e` | Testa o app inteiro em telas de celular (ver [Testes automatizados](#testes-automatizados)) |
| `npm test` | Testes unitários |
| `npm run icons` | Regenera os ícones da PWA |

## Conectando ao Supabase

1. Crie um projeto gratuito em [supabase.com](https://supabase.com).
2. No **SQL Editor**, execute em ordem [`0001_init.sql`](supabase/migrations/0001_init.sql) e [`0002_endurecimento_seguranca.sql`](supabase/migrations/0002_endurecimento_seguranca.sql). Eles criam tabelas, PostGIS, gatilhos, RLS, o bucket de fotos e as proteções extras.
3. Em **Authentication → Users**, crie o usuário do gestor e autorize-o:
   ```sql
   insert into managers (user_id) values ('<uuid-do-usuario>');
   ```
4. Copie `.env.example` para `.env.local` e preencha com a **URL** e a **anon key** (Project Settings → API):
   ```bash
   VITE_SUPABASE_URL=https://<projeto>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key>
   ```
5. Rode `npm run dev` de novo.

Os municípios usam polígonos simplificados. Para produção, substitua pelos limites oficiais do IBGE em `src/lib/municipalities.ts` e na tabela `municipalities`.

## Testar no celular (publicação rápida)

O link precisa ser **HTTPS**: sem isso o celular bloqueia o GPS e a instalação do app. Por isso abrir pelo IP do computador (`http://192.168...`) não serve para testar tudo.

Sem as variáveis do Supabase o app sobe em **modo demonstração**: os dados ficam em cada celular e o painel do gestor abre sem senha. Serve para testar, não para uso real.

### Opção 1: Netlify Drop (uns 2 minutos, sem configurar nada)

1. Gere o build: `npm run build`
2. Abra <https://app.netlify.com/drop> e arraste a pasta `dist` para a página.
3. Abra no celular o link `https://...netlify.app` que aparecer. Crie uma conta grátis para o link não expirar.

Para atualizar, gere o build de novo e arraste a pasta na aba *Deploys* do mesmo site.

### Opção 2: Cloudflare Pages ligado ao GitHub (link fixo, atualiza sozinho)

1. Em <https://dash.cloudflare.com>, vá em *Workers & Pages* → *Create* → *Pages* → *Connect to Git* e escolha este repositório.
2. Comando de build `npm run build`, pasta de saída `dist`, variável `NODE_VERSION` = `24`.
3. Cada merge na `main` publica uma versão nova.

### Opção 3: túnel temporário a partir do computador

Em dois terminais:

```bash
npm run build && npm run preview
npx cloudflared tunnel --url http://localhost:4173
```

O segundo comando mostra um link `https://...trycloudflare.com`, que só funciona enquanto os dois estiverem rodando. O `vite.config.ts` já libera esse domínio no `preview`.

### Instalar como app

- **Android (Chrome):** menu ⋮ → *Instalar app*.
- **iPhone (Safari):** botão Compartilhar → *Adicionar à Tela de Início*.

## Deploy

Para produção, use a Netlify ou o Cloudflare Pages como acima e cadastre no painel `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (só a chave pública `anon`, **nunca** a `service_role`). Os arquivos `public/_redirects` (rotas) e `public/_headers` (segurança) já vão junto no build.

## Testes automatizados

```bash
npm test                               # regras de negócio (Vitest)
npx playwright install chromium        # uma vez só, baixa o navegador de teste
npm run test:e2e                       # o app inteiro em telas de celular
npm run test:e2e:ver                   # o mesmo, assistindo passo a passo
```

Os testes de ponta a ponta (pasta `e2e/`) fazem o build e usam o modo demonstração:

- **Funcionalidades** (em Android e numa tela de 320px): tutorial, mapa e filtros, escolha de bairro, apoio a um relato, busca de protocolo, o relato completo com foto, GPS e sem internet, e o painel do gestor (andamento, resolução com foto e abas).
- **Layout** (`telas.spec.ts`): abre cada tela em 320, 360 e 390px, celular deitado, tablet e computador, e acusa rolagem lateral, texto cortado, botão pequeno para o dedo, coberto ou fora da vista. Os prints ficam em `test-results/telas/`.

## Estrutura

```text
src/
  components/
    m3/          # Componentes Material 3 Expressive (botões, chips, campos, bottom sheet, snackbar…)
  styles/        # theme.css (gerado) e m3.css (tipografia, forma, movimento, camadas de estado)
  features/
    citizen/     # Mapa público, registro em 4 passos, protocolo e validação Antes/Depois
    manager/     # Login, mapa de calor, filtros, fila de prioridade e resolução
  lib/           # API (Supabase/demo), geofencing, score, protocolo, compressão, IndexedDB, fila offline
  types/         # Tipos TypeScript
supabase/
  migrations/    # Schema, RLS e Storage
scripts/         # Geradores de ícones do PWA e do tema de cores (TypeScript, rodam direto no Node)
```

## Design (Material 3 Expressive)

- **Cores**: `npm run theme` gera `src/styles/theme.css` (claro e escuro) a partir do azul da marca, com o algoritmo oficial do Google. As cores das categorias são harmonizadas com a marca, e um teste garante contraste AA em 40 pares texto/fundo.
- **Ícones**: Material Symbols (Rounded) em SVG local, no lugar de emojis.
- **Acessibilidade**: texto de conteúdo ≥ 16px, áreas de toque ≥ 48dp (inclusive o zoom do mapa), foco visível, bottom sheet com Esc e foco preso, `prefers-reduced-motion` e `prefers-color-scheme` respeitados.

## Privacidade (LGPD) e segurança

- **Aviso em linguagem simples** na rota `/privacidade`: o que não é coletado, o que fica público e o que fica no aparelho.
- **Sem cadastro do cidadão**: não coletamos nome, CPF, e-mail ou telefone. O acompanhamento é só pelo protocolo anônimo.
- **Fotos sem metadados**: a compressão no navegador redesenha a imagem e descarta o EXIF, inclusive o GPS embutido.
- **RLS no Supabase**: qualquer pessoa pode inserir um relato válido, mas não pode forjar status, contadores ou foto de resolução; só gestores cadastrados em `managers` alteram status, e o banco recusa "Resolvido" sem foto.
- **Fotos só do próprio Storage**: o banco guarda apenas o caminho do arquivo (`reports/<protocolo>/longe.webp`), confere se ele existe e a URL é montada no app. Não é possível apontar a foto para outro site. O bucket aceita só WebP/JPEG de até 2 MB com nomes no formato esperado.
- **Limite de abuso**: no máximo 10 apoios e 10 validações por relato por minuto.
- **Cabeçalhos HTTP** (`public/_headers`): CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy` e `Permissions-Policy` (câmera, microfone e localização só no próprio site).
- **Chaves**: o front-end usa apenas a `anon key` (pública por natureza no Vite, protegida pela RLS). A `service_role` nunca entra no projeto. `.env*` está no `.gitignore`.
- **XSS**: textos digitados são exibidos com o escape padrão do React; `dangerouslySetInnerHTML` não é usado.

**Limitações conhecidas do MVP**: não há limite por IP nem captcha para novos relatos (exigiria uma Edge Function com Cloudflare Turnstile, também gratuito); o "um apoio por aparelho" é só no navegador. Se o deploy for feito sem as variáveis do Supabase, o app entra em modo demonstração, com dados apenas no aparelho e painel sem senha.

## Fluxo de desenvolvimento

Toda mudança segue: **Issue → branch semântica (`feat/`, `fix/`, `docs/`, `refactor/`, `chore/`) → commits pequenos `<tipo>(<escopo>): <descrição>` → Pull Request com `Closes #n` → revisão (tipos, build, testes e varredura de segredos) → merge**.

## Declaração de uso de IA

Conforme o edital, declaro que este projeto foi desenvolvido com auxílio de inteligência artificial: o **Claude Code** (Anthropic, modelo Claude Opus 5.5) foi usado para gerar e revisar código, testes, o schema do banco e a documentação, a partir da especificação técnica escrita pelo autor. Todas as decisões de produto e a validação final são do autor.

## Referências

- Banco Mundial — retorno ao cidadão e engajamento em plataformas de zeladoria
- mySociety (FixMyStreet) — relatos com foto têm maior taxa de resolução
- Na Minha Rua LX — visualização de dados para o gestor
- Matthews et al. / SeeClickFix — desigualdade de acesso e viés territorial
- [Material Design 3](https://m3.material.io/blog) · [Laws of UX](https://lawsofux.com/) · [Heurísticas de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/) · [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-ios)

Mapas © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Município atendido e dados de localização

O Sinaliza atende **Piripiri – PI** (código IBGE 2208403). Os dados ficam em `src/data/municipio.json`, gerado por:

```bash
npm run localidade          # padrão: 2208403 (Piripiri-PI)
npm run localidade 2211001  # outro município, pelo código do IBGE
```

| Dado | Fonte (gratuita) |
|---|---|
| Nome, UF e limite do município | IBGE — API de localidades e de malhas (`servicodados.ibge.gov.br`) |
| Nomes oficiais dos 30 bairros | IBGE — Censo 2022, API SIDRA (tabela 9923) |
| Área de cada bairro (para saber o bairro de um ponto) | IBGE — malha de bairros do Censo 2022 |
| Ruas com nome (busca de local) | © colaboradores do OpenStreetMap (ODbL) |

O app não desenha as divisões dos bairros: o relato guarda o **nome da rua e do bairro**, usados no filtro da tela inicial e nos gráficos do gestor. Tudo vai junto no app, então a busca de rua funciona sem internet e o que a pessoa digita não sai do aparelho.

