---
name: Open Judy — Poder Judiciário
description: Sistema Institucional de Degravação Audiovisual, Custódia Documental PDF e Instrução Processual (Resoluções CNJ nº 65/2008, nº 105/2010 e nº 332/2020)
colors:
  primary: "#2563eb"
  primary-deep: "#1d4ed8"
  primary-soft: "#60a5fa"
  regimental-gold: "#d97706"
  homologation-emerald: "#10b981"
  contradiction-crimson: "#e63946"
  regimental-violet: "#7c3aed"
  plenary-slate-bg: "#0b0f17"
  chamber-sidebar: "#0f1522"
  cabinet-graphite-card: "#111827"
  cabinet-graphite-hover: "#1a2333"
  recessed-input: "#161f2e"
  hairline-border: "#1e293b"
  forensic-ink-light: "#f8fafc"
  muted-slate: "#94a3b8"
  autos-paper-light: "#ffffff"
  autos-border-light: "#cbd5e1"
  autos-ink-dark: "#0f172a"
typography:
  display:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Source Serif 4, Georgia, Times New Roman, serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0em"
  body:
    fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "0.02em"
    fontFeature: "tnum"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  full: "9999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.forensic-ink-light}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "38px"
  button-primary-hover:
    backgroundColor: "{colors.primary-deep}"
    textColor: "{colors.forensic-ink-light}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "38px"
  button-secondary:
    backgroundColor: "{colors.recessed-input}"
    textColor: "{colors.forensic-ink-light}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.hairline-border}"
    textColor: "{colors.forensic-ink-light}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "36px"
  card-institutional:
    backgroundColor: "{colors.cabinet-graphite-card}"
    textColor: "{colors.forensic-ink-light}"
    rounded: "{rounded.md}"
    padding: "20px"
  input-judicial:
    backgroundColor: "{colors.recessed-input}"
    textColor: "{colors.forensic-ink-light}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
    height: "36px"
  chip-status:
    backgroundColor: "{colors.recessed-input}"
    textColor: "{colors.primary-soft}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: "2px 8px"
---

# Design System: Open Judy — Poder Judiciário

## Overview

**Creative North Star: "A Câmara de Instrução Digital (Soberania Jurisdicional)"**

O sistema visual do Open Judy projeta a sobriedade, a autoridade pública e o rigor analítico de um gabinete de magistrado e de uma sala de sessões do Poder Judiciário brasileiro. Ele combina a tradição editorial dos autos e termos de audiência — expressa pela tipografia serifada institucional nos títulos de dossiês e capas processuais — com a precisão cirúrgica de um laboratório probatório acústico e documental, onde cada carimbo de tempo em milissegundos, versão de diretriz de IA e hash criptográfico SHA-256 é imediatamente legível e auditável.

A densidade informacional é intencionalmente alta, porém silenciosa e estruturada. Em vez de cartões flutuantes com amplos espaços vazios de marketing ou efeitos decorativos de startups de consumo, a interface organiza tabelas de pauta, visualizadores de PDF lado a lado com texto indexado e players de vídeo sincronizados com transcrições por meio de divisórias estruturais de `1px` (`hairlines`) e camadas tonais contidas. O sistema opera de forma nativa tanto no modo escuro de gabinete quanto no modo claro de papel de autos, mantendo contraste estrito WCAG AA em ambos.

Rejeições visuais confirmadas: são estritamente proibidos gradientes neon ou decorativos, sombras difusas coloridas, animações elásticas (`bounce`/`spring`), barras superiores duplicadas, rótulos redundantes de seção na barra lateral e qualquer texto abaixo do piso legível de `11px`.

**Key Characteristics:**
- **Dualidade Editorial-Forense:** Títulos institucionais em serifada clássica (`Source Serif 4`) combinados com corpo funcional (`Plus Jakarta Sans`) e telemetria tabular estrita (`JetBrains Mono` com `tabular-nums`).
- **Arquitetura em Camadas com Fios de 1px (Hairline-Layered):** Hierarquia construída por degraus sutis de luminância entre fundo de plenário, cartões de gabinete e campos rebaixados, delimitados por bordas nítidas de `1px`.
- **Soberania Cromática Adaptativa:** Azul Soberania CNJ como cor primária padrão, com suporte dinâmico em tempo real a cinco presets institucionais e temas Escuro (`dark`) e Claro (`light`) sincronizados via variáveis CSS e cookies SSR.
- **Integridade Visual da Prova:** Destaque semântico imediato para estados de degravação, alertas de contradição em depoimentos, custódia SHA-256 e trechos grifados (`<mark>`) em buscas full-text estilo Google.

## Colors

A paleta equilibra superfícies de ardósia profunda e papel de autos com acentos institucionais de alto contraste semântico, garantindo leitura confortável durante horas de instrução processual.

### Primary
- **Azul Soberania CNJ** (`--accent-color` / `{colors.primary}`): Cor de comando primária do sistema, empregada em botões de ação principal (*Autuar Processo*, *Adicionar Documento PDF*, *Abrir Termo*), indicadores de aba ativa, anéis de foco de teclado e links de destaque.
- **Azul Regimental Profundo** (`--accent-color-dark` / `{colors.primary-deep}`): Estado de `:hover` e `:active` para ações primárias e cor principal de texto/botão de destaque quando o tema Claro (`[data-theme="light"]`) está ativo para assegurar contraste WCAG AA sobre fundo branco.
- **Azul Celeste de Referência** (`--accent-color-light` / `{colors.primary-soft}`): Usado para títulos clicáveis na busca estilo Google de documentos PDF, citações de carimbos de tempo e realces sobre superfícies escuras.

### Secondary
- **Ouro Regimental** (`{colors.regimental-gold}`): Reservado para selos de governança normativa (Resoluções CNJ nº 105/2010 e nº 332/2020), indicadores de degravação em andamento, alertas de versão de prompt desatualizada e grifos (`<mark>`) de termos localizados em documentos PDF e transcrições.
- **Esmeralda de Homologação** (`{colors.homologation-emerald}`): Indica conclusão de degravação audiovisual, integridade criptográfica SHA-256 verificada, blocos processados com sucesso e status operacional saudável das filas RabbitMQ.

### Tertiary
- **Carmim de Contraditório** (`{colors.contradiction-crimson}`): Sinaliza divergências e contradições probatórias detectadas entre depoimentos, falhas de processamento (`DLQ`) e ações destrutivas; também disponível como preset de identidade institucional.
- **Violeta Regimental** (`{colors.regimental-violet}`): Identifica metadados de versionamento de prompts (`PROMPT_AUDIO_VIDEO_TRANSCRIPTION v3`) e diretrizes de modelos de IA.

### Neutral
- **Ardósia Noturna de Plenário** (`--color-bg` / `{colors.plenary-slate-bg}`): Tela de fundo principal da aplicação no modo escuro.
- **Câmara Lateral & Topo** (`--color-sidebar`, `--color-header` / `{colors.chamber-sidebar}`): Superfície estrutural da barra lateral esquerda e da barra superior unificada (`h-16`).
- **Grafite de Gabinete** (`--color-card` / `{colors.cabinet-graphite-card}`): Superfície padrão de cartões, tabelas de pauta, painéis de dossiê e modais.
- **Grafite de Inspeção** (`--color-card-hover` / `{colors.cabinet-graphite-hover}`): Estado de `:hover` sobre linhas de tabela e cartões interativos.
- **Recesso de Formulário** (`--color-input` / `{colors.recessed-input}`): Fundo rebaixado para campos de busca, seletores `<select>`, pílulas de filtro e contadores de KPI.
- **Fio Estrutural de 1px** (`--color-border` / `{colors.hairline-border}`): Divisor universal de `1px` entre painéis, cabeçalhos, células de tabela e bordas de cartões.
- **Tinta Forense Clara** (`--foreground` / `{colors.forensic-ink-light}`): Texto primário de máxima legibilidade sobre superfícies escuras.
- **Ardósia Silenciosa** (`--color-muted` / `{colors.muted-slate}`): Rótulos secundários, metadados complementares e textos de apoio (`Sem processo vinculado`, `—`).
- **Papel de Autos** (`{colors.autos-paper-light}` com fundo `{colors.forensic-ink-light}`, borda `{colors.autos-border-light}` e tinta `{colors.autos-ink-dark}`): Equivalentes estruturais automáticos quando `[data-theme="light"]` está ativo.

### Named Rules
**The Dynamic Accent Sovereignty Rule.** Todo componente que utiliza a cor de destaque primária deve referenciar os tokens dinâmicos (`bg-crimson`, `text-crimson`, `border-crimson` mapeados para `var(--accent-color)`) em vez de classes estáticas fixas, permitindo que a escolha de tema e cor na Configuração Administrativa (`/config`) ou Preferências (`/settings`) reflita instantaneamente em toda a interface.

**The Semantic Restraint Rule.** Cores semânticas (Esmeralda, Ouro Regimental e Carmim) comunicam exclusivamente estado probatório, integridade criptográfica ou status de fila; nunca devem ser usadas como decoração estética em cabeçalhos neutros.

## Typography

**Display Font:** `Source Serif 4` (com fallback para `Georgia`, `Times New Roman`, `serif`)
**Body Font:** `Plus Jakarta Sans` (com fallback para `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (com fallback para `ui-monospace`, `SFMono-Regular`, `monospace`)

**Character:** O pareamento une a dignidade editorial das publicações oficiais do Judiciário (`Source Serif 4`) com a nitidez geométrica contemporânea para leitura prolongada em tela (`Plus Jakarta Sans`) e o alinhamento numérico rigoroso (`JetBrains Mono` com `font-variant-numeric: tabular-nums`) indispensável para números CNJ, carimbos de tempo `MM:SS.d` e hashes SHA-256.

### Hierarchy
- **Display** (`700`, `1.25rem` a `1.5rem` / `20px–24px`, `line-height: 1.25`, `letter-spacing: -0.015em`): Títulos principais de páginas institucionais (*Pauta de Audiências*, *Acervo de Autos Processuais*, *Acervo de Documentos Judiciais Digitais*).
- **Headline** (`700`, `1rem` a `1.125rem` / `16px–18px`, `line-height: 1.35`, `letter-spacing: -0.01em`): Títulos de dossiês de audiência, títulos clicáveis na busca estilo Google de documentos PDF e cabeçalhos de seções probatórias.
- **Title** (`600–700`, `0.875rem` / `14px`, `line-height: 1.4`): Cabeçalhos de cartões laterais, títulos de modais e nomes de documentos/processos em destaque.
- **Body** (`400–500`, `0.75rem` a `0.875rem` / `12px–14px`, `line-height: 1.6`, largura máxima de leitura `65ch–75ch` em textos corridos): Transcrições de falas, resumos executivos, trechos extraídos de PDFs e descrições operacionais.
- **Label** (`600–700`, `0.6875rem` a `0.75rem` / `11px–12px`, `letter-spacing: 0.02em`, `tabular-nums`): Cabeçalhos de colunas de tabela, numeração única CNJ (`0000000-00.0000.0.00.0000`), carimbos de tempo (`04:12.8`), versões de prompt (`v3`) e hashes SHA-256.

### Named Rules
**The 11px Legibility Floor Rule.** Nenhum texto, selo, carimbo de tempo ou metadado na interface pode ter tamanho inferior a `11px` (`0.6875rem` / `text-[11px]`). Tamanhos sub-11px (`9px`, `10px`) são proibidos.

**The Tabular Forensics Rule.** Todo número de processo CNJ, contador de blocos (`12/15`), duração de mídia, estimativa de tempo (ETA) e hash SHA-256 deve obrigatoriamente utilizar `font-mono` com `tabular-nums` para evitar deslocamento horizontal durante atualizações em tempo real.

## Layout

A aplicação adota uma arquitetura de gabinete em tela cheia (`min-h-screen flex`), estruturada em três zonas coordenadas:

1. **Barra Lateral Institucional Fixa (`Sidebar`, largura `256px` / `w-64` expandida ou `80px` / `w-20` recolhida):** Cabeçalho de marca de `64px` (`h-16`) alinhado exatamente com a barra superior, seguido diretamente pelos links de navegação principal (sem subtítulos de seção redundantes) e rodapé com seletor rápido de perfil em grade de **2 linhas por 2 colunas** (`grid-cols-2 gap-1.5`).
2. **Barra Superior Unificada (`Header`, altura `64px` / `h-16`):** Uma única faixa horizontal contendo à esquerda o botão de recolhimento do menu e a identificação normativa compacta (`PODER JUDICIÁRIO • RES. CNJ Nº 105/2010 & Nº 332/2020`), ao centro a barra de busca judicial global com seletor de escopo, e à direita a identificação da vara/gabinete e a central de notificações.
3. **Área de Trabalho de Largura Total (`w-full max-w-none`):** Todas as páginas operacionais — incluindo `/hearings`, `/cases`, `/documents`, `/config` e `/settings` — ocupam 100% da largura útil do painel principal (`px-4 sm:px-6 lg:px-8 py-6`), sem confinar formulários de configuração ou tabelas dentro de cartões estreitos centralizados.

Para páginas de inspeção detalhada, o sistema utiliza grades assimétricas de 12 colunas (`grid-cols-1 lg:grid-cols-12 gap-4` ou `gap-5`):
- **Dossiê de Audiência (`/hearings/[id]`):** Coluna esquerda fixa (`5/12`, `lg:sticky lg:top-4`) com cabeçalho do termo, vínculo processual e player audiovisual sincronizado; coluna direita (`7/12`) com abas de Degravação Oficial, Blocos de Mídia, Termo de Audiência (Ata), Síntese Probatória & Contraditório e Assessoria de Instrução.
- **Detalhes do Documento PDF (`/documents/[id]`):** Coluna esquerda (`8/12`) alternando entre o visualizador nativo do PDF (`<iframe>` de `720px` de altura) e o texto extraído com busca interna; coluna direita (`4/12`) dedicada ao vínculo opcional com processo (`1 Processo → N Documentos`) e à custódia criptográfica SHA-256.

## Elevation & Depth

O Open Judy adota uma filosofia **Estrutural em Camadas com Fios de 1px (Hairline-Layered)**. A profundidade não depende de sombras dramáticas, mas do contraste preciso entre três planos de superfície separados por bordas de `1px solid var(--color-border)`:
1. **Plano Base (`--color-bg`):** O fundo contínuo da tela (`#0b0f17` no escuro / `#f8fafc` no claro).
2. **Plano de Contêiner (`--color-card`):** Cartões, cabeçalhos de página e tabelas de dados (`#111827` no escuro / `#ffffff` no claro) com `shadow-sm` quase imperceptível.
3. **Plano Rebaixado (`--color-input`):** Campos de entrada, seletores `<select>`, filtros e células de KPI (`#161f2e` no escuro / `#f1f5f9` no claro).

### Shadow Vocabulary
- **Repouso Estrutural** (`box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05)` / `shadow-sm`): Aplicado a cartões de cabeçalho, tabelas e painéis de dossiê para assentar o contêiner sem criar flutuação artificial.
- **Barra Fixa e Paginação** (`box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.25)` com `backdrop-blur-md`): Usado exclusivamente em barras de paginação inferiores fixas (`sticky bottom-0`) e no cabeçalho superior (`sticky top-0`).
- **Modal e Popover Judicial** (`box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.65)` / `shadow-2xl` sobre backdrop `bg-black/75 backdrop-blur-sm`): Reservado para diálogos modais de inclusão de audiência, upload de PDF e reprodutor rápido de vídeo.

### Named Rules
**The Hairline Authority Rule.** Toda separação entre regiões de informação — cabeçalho e corpo de cartão, linhas de tabela (`divide-y`), colunas de metadados — é feita por uma linha contínua de `1px` (`border-dark-border`), nunca por sombras internas pesadas ou espaçamentos vagos.

## Shapes

A linguagem formal é retangular, contida e arquitetônica, refletindo documentos oficiais e sistemas de controle jurisdicional:
- **Contêineres Principais, Tabelas e Cartões de Página (`8px` / `{rounded.md}`):** Borda padrão (`rounded-lg`) para todos os cartões institucionais, tabelas de pauta e painéis de configuração.
- **Botões, Inputs e Seletores Dropdown (`8px` / `{rounded.md}`):** Cantos consistentes de `8px` com borda de `1px`, alinhando controles de formulário e botões de ação na mesma família geométrica.
- **Pílulas Internas, Abas Compactas e Badges Técnicos (`6px` / `{rounded.sm}`):** Cantos levemente suavizados (`rounded-md` / `rounded`) para selos de versão de prompt, tipos documentais, hashes SHA-256 e botões da grade 2×2 de seleção de perfil.
- **Indicadores de Status de Pipeline (`9999px` / `{rounded.full}`):** Pílulas totalmente arredondadas (`rounded-full`) contendo um ponto luminoso de `6px` (`w-1.5 h-1.5 rounded-full`) seguido do rótulo de estado (`concluído`, `transcrevendo`, `na fila`, `falha`), distinguindo imediatamente status dinâmicos de etiquetas estáticas de classificação.

## Components

Os componentes seguem a diretriz **"Sóbrios, Táteis e Precisos"**: resposta imediata ao cursor, estados desabilitados explicitamente sinalizados com cadeado e alvos de clique mínimos de `36px` (`min-h-[36px]`).

### Buttons
- **Shape:** Cantos de `8px` (`{rounded.md}`), altura mínima de `36px` a `38px`, tipografia `12px` (`font-semibold` ou `font-bold`) com ícone de `14px–16px` alinhado à esquerda (`gap-1.5` ou `gap-2`).
- **Primary (`{components.button-primary}`):** Fundo em Azul Soberania CNJ (`var(--accent-color)`), texto branco (`#ffffff`), sombra sutil `shadow-sm`.
- **Hover / Focus:** Transição específica de cor (`transition-colors duration-150`) para `--accent-color-dark` (`#1d4ed8`); foco visível com anel externo de `2px solid var(--accent-color)` e `outline-offset: 2px`.
- **Secondary / Surface (`{components.button-secondary}`):** Fundo rebaixado (`bg-dark-input`), borda de `1px` (`border-dark-border`), texto `slate-200` que transiciona para branco sobre `bg-dark-pill` no `:hover`.
- **Disabled / Locked State:** Quando uma ação é bloqueada por regra de negócio (como o botão *Reprocessar Vídeo* quando `activePromptVersion <= videoProcessedVersion`), aplica-se `opacity-60 cursor-not-allowed select-none`, ícone de cadeado (`Lock`) e `title` explicativo.

### Chips
- **Status Chips (`.status-badge-success`, `.status-badge-warning`, `.status-badge-danger`, `.status-badge-info`):** Fundo translúcido tonal no modo escuro e pastel de alto contraste no modo claro, sempre com borda de `1px` e texto semântico com contraste `>= 4.5:1`.
- **Metadata & Prompt Version Chips (`{components.chip-status}`):** Formato retangular compacto (`6px` radius), fonte `JetBrains Mono` `11px`, exibindo versão de diretriz (`Prompt: v3 (OPT_V1_DIARIZATION_SURGICAL)`) ou truncamento de hash SHA-256 (`a4f9c2e18b04...`).

### Cards / Containers
- **Corner Style:** `8px` (`{rounded.md}`).
- **Background:** Grafite de Gabinete (`{colors.cabinet-graphite-card}`) no tema escuro e Papel de Autos (`{colors.autos-paper-light}`) no tema claro.
- **Shadow Strategy:** `shadow-sm` estrutural em repouso; mudança de borda para `border-crimson/50` ou `border-dark-muted/60` no `:hover` de cartões clicáveis.
- **Border:** `1px solid var(--color-border)`.
- **Internal Padding:** `16px` (`p-4`) para cartões densos de listagem e `20px` (`p-5`) para cabeçalhos institucionais e painéis principais.

### Inputs / Fields
- **Style:** Fundo rebaixado (`{colors.recessed-input}` no escuro / `#ffffff` no claro), borda `1px solid var(--color-border)` (`#94a3b8` no claro), raio de `8px` (`{rounded.md}`), padding `8px 14px`.
- **Dropdowns de Vínculo Processual (`<select>`):** Sempre visíveis na inclusão e edição de audiências e documentos PDF, listando exclusivamente os processos cadastrados no acervo com a opção inicial `"Sem processo vinculado (Opcional)"`.
- **Focus:** Mudança imediata da cor da borda para `var(--accent-color)` (`focus:outline-none focus:border-crimson`).

### Navigation
- **Sidebar (`Sidebar.tsx`):** Menu vertical esquerdo com cabeçalho institucional de `64px`, itens de navegação diretos com ícone `16px` + rótulo `12px font-semibold` (item ativo destacado com fundo `bg-crimson/15`, texto branco/acento e barra vertical esquerda de `3px` em `bg-crimson`), item *Corregedoria & Auditoria* restrito a administradores (`isAdmin`) e rodapé com seletor de perfil em **2 linhas** (`grid-cols-2 gap-1.5`).
- **Unified Top Bar (`Header.tsx`):** Barra única `h-16` com botão de colapso da sidebar, selo normativo CNJ, busca global centralizada com filtro de escopo e controles de sessão/notificações à direita.

### Dual-Mode Document Explorer & Google-Style Search (`/documents`)
- **Signature Pattern:** Permite alternar instantaneamente a visualização do acervo de PDFs entre **Tabela Institucional (`TABLE`)** — com colunas de título/arquivo, classificação, processo vinculado opcional, páginas/tamanho e hash SHA-256 — e **Busca Estilo Google (`GOOGLE`)**, que apresenta cada documento com linha de citação (`openjudy://acervo/documentos/... • PDF • N págs`), título editorial em destaque linkando para `/documents/[id]`, contador de ocorrências e snippet do texto extraído do PDF com os termos pesquisados grifados em `<mark>`.

## Do's and Don'ts

### Do:
- **Do** utilizar páginas em largura total (`w-full max-w-none`) para todas as superfícies do sistema, incluindo `/config`, `/settings`, `/documents`, `/hearings` e `/cases`.
- **Do** exibir exclusivamente um `<select>` (dropdown) de processos cadastrados para o campo *Processo Vinculado (Opcional)* na adição e edição de audiências e documentos PDF.
- **Do** ocultar os valores de *Ato / Audiência* (`hearingType`) e *Órgão Julgador* (`courtJurisdiction`) na tabela e nos cards de audiências quando a audiência não estiver vinculada a um processo (`—`).
- **Do** exibir na coluna *Magistrado(a) Presidente* apenas nomes reais de magistrados efetivamente extraídos da gravação do vídeo, exibindo `—` quando não houver identificação nominal.
- **Do** usar transições CSS explícitas por propriedade (`transition-colors`, `transition-opacity`, `transition-[width]`) e respeitar `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** inventar ou exibir números de processo CNJ fictícios (`0000000-...`, `100000X-...`) ou fazer fallback de *Magistrado(a) Presidente* para o primeiro participante da lista (`parts[0]`).
- **Don't** duplicar barras superiores ou adicionar cabeçalhos de seção redundantes (como *"Módulos Jurisdicionais"* ou *"Lotação:"*) na barra lateral.
- **Don't** utilizar tamanhos de fonte inferiores a `11px` (`text-[9px]`, `text-[10px]`) ou a classe genérica `transition-all` em nenhum componente.
- **Don't** fixar cores de destaque em hexadecimal estático nos componentes quando o elemento deve responder ao tema e à cor institucional configurados em `/config` e `/settings`.
