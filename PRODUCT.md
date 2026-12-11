# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Usuários Primários (Uso Estritamente Interno do Tribunal)**:
  - **Magistrados(as) (Juízes e Desembargadores)**: Conduzem audiências de instrução e julgamento, inspecionam depoimentos orais sincronizados com o vídeo, avaliam pontos controvertidos e contradições apontadas nos autos, e homologam/assinam termos de audiência e minutas decisórias.
  - **Assessores(as) de Gabinete e Servidores Judiciais**: Organizam o acervo de autos processuais, juntam e indexam peças processuais em PDF, acompanham a fila de degravação audiovisual, elaboram minutas de termos de audiência (atas) e realizam pesquisas comparativas multi-contexto nos cadernos judiciais.
  - **Administradores do Tribunal & Corregedoria (Interno)**: Gerenciam parâmetros globais do sistema, modelos e diretrizes (prompts) de IA versionados, filas de processamento assíncrono (RabbitMQ) e trilhas de auditoria operacional.
- **Escopo Excluído**: O sistema é dedicado exclusivamente ao uso interno jurisdicional e administrativo do Tribunal (Gabinete, Secretaria e Corregedoria), não sendo voltado ao atendimento externo de advogados ou consulta pública de cidadãos.

## Product Purpose

O **Open Judy** é uma plataforma institucional de inteligência artificial e escrituração digital para o Poder Judiciário brasileiro. Seu objetivo é acelerar a instrução processual, a análise probatória oral e documental e a elaboração de minutas em gabinete, garantindo rastreabilidade probatória integral e supervisão humana obrigatória do Magistrado.

O sucesso do produto significa:
- Reduzir drasticamente o tempo gasto por magistrados e assessores revisando horas de gravações audiovisuais de audiências, permitindo navegação instantânea por fala, depoente, carimbo de tempo sub-segundo e contradição detectada.
- Unificar a pesquisa e o confronto entre provas orais (vídeo/áudio degravados) e provas documentais (peças em PDF indexadas com hash criptográfico SHA-256).
- Assegurar conformidade estrita com as normas do Conselho Nacional de Justiça (**Resolução CNJ nº 65/2008**, **Resolução CNJ nº 105/2010** e **Resolução CNJ nº 332/2020**).

## Positioning

Diferentemente de ferramentas genéricas de transcrição ou assistentes jurídicos de texto isolados, o **Open Judy** opera como uma plataforma forense multimodal integrada ao fluxo real de gabinete judicial:
1. **Sincronismo Acústico-Textual de Precisão Forense**: Combina diarização multimodal (Gemini) com alinhamento acústico por energia RMS adaptativa (20ms) e programação dinâmica de Viterbi, vinculando cada frase e cada contradição ao milissegundo exato do vídeo da audiência.
2. **Versionamento Auditável de Diretrizes de IA**: Cada bloco de mídia degravado e cada análise probatória registra a versão exata do prompt (`promptVersion`) e do pipeline (`pipelineVersion`), bloqueando reprocessamentos redundantes e permitindo auditoria pela Corregedoria.
3. **Custódia Documental e Cruzamento Probatório**: Integra o acervo de vídeos de audiência, documentos PDF com extração textual e hash SHA-256 (`document-service`), cadernos multi-contexto (`notebook-service`) e agentes especializados (`agent-garden`).

## Operating Context

- **Ambiente de Uso**: Gabinetes de magistrados, salas de audiência, secretarias de vara e corregedoria em sessões de trabalho prolongadas em monitores desktop/widescreen e notebooks institucionais.
- **Rituais e Fluxos Judiciais**:
  - **Autuação e Gestão de Processos (`case-service`)**: Cadastro de processos no padrão de Numeração Única do CNJ (Res. nº 65/2008), aos quais pertencem os metadados de **Órgão Julgador / Vara / Comarca** e **Natureza do Ato Processual (TPU/CNJ)**.
  - **Degravação e Instrução de Audiências (`transcription-service` & `transcription-pipeline`)**: Ingestão de gravações extensas (de 1 minuto a mais de 10 horas), divididas em blocos sequenciais com preservação de contexto, geração de termo de audiência (ata) e detecção assíncrona de contradições entre depoimentos.
  - **Custódia e Pesquisa de Documentos PDF (`document-service`)**: Inclusão de documentos PDF com cálculo de hash SHA-256, extração automática de texto e consulta tanto em **Tabela Institucional** quanto em **Busca Estilo Google** com destaque de trechos (`<mark>`), além de visualização nativa do PDF em página dedicada.
  - **Auditoria e Governança (`task-audit-service` & `config-service`)**: Monitoramento em tempo real de tarefas assíncronas via RabbitMQ e configuração de prompts, modelos e identidade visual institucional.

## Capabilities and Constraints

- **Relações de Domínio e Vínculo Processual Opcional**:
  - **1 Processo → N Audiências** e **1 Processo → N Documentos PDF**.
  - O vínculo de uma audiência ou de um documento PDF a um processo é **opcional** (`nullable`): registros audiovisuais e documentos PDF podem ingressar no acervo sem processo vinculado e ser vinculados ou desvinculados posteriormente.
  - A seleção de **Processo Vinculado** na inclusão ou edição de audiências e documentos deve ocorrer exclusivamente por meio de **dropdown (`<select>`) de processos efetivamente cadastrados** no sistema (nunca por digitação livre de números não cadastrados).
  - Os campos **Órgão Julgador / Vara / Comarca** e **Natureza do Ato Processual (TPU/CNJ)** pertencem ao cadastro do **Processo** (`Case`); quando uma audiência não está vinculada a um processo, esses campos não devem ser solicitados no upload nem exibidos na tabela/listagem de audiências.
- **Proibição Estrita de Dados Fictícios ou Mocados**:
  - É proibido gerar números de processo CNJ fictícios (ex.: `0000000-...` ou `100000X-...`), criar processos sintéticos em scripts de carga (`scripts/populate`) ou exibir nomes de magistrados/participantes mocados.
  - Na listagem de audiências, o campo **Magistrado(a) Presidente** deve exibir apenas o nome real do(a) magistrado(a) efetivamente extraído da gravação audiovisual (ou `—` quando não houver magistrado nominalmente identificado no vídeo, sem jamais usar fallback para partes/advogados ou rótulos genéricos como `"Magistrado"`).
- **Regra de Reprocessamento de Vídeo**:
  - O botão de reprocessamento de vídeo deve permanecer estritamente desabilitado quando a mídia já tiver sido processada na versão ativa do prompt (`activePromptVersion <= videoProcessedVersion`), habilitando-se apenas diante de uma nova versão de diretriz.
- **Arquitetura de Mensageria e Infraestrutura**:
  - Processamento assíncrono padronizado em **RabbitMQ** (`open-judy-rabbitmq:5672`) com auditoria centralizada em `task-audit-service` (`:8091`), balanceamento de carga via Nginx (`open-judy-nginx-lb` em `:8080` e `:8000`) e zero chaves/segredos versionados no Git.

## Brand Commitments

- **Identidade Institucional**: *Open Judy — Plataforma Institucional do Poder Judiciário (Soberania Jurisdicional / Conformidade CNJ)*.
- **Voz e Terminologia**: Linguagem técnico-jurídica forense precisa em português brasileiro (*Autos Processuais*, *Termo de Audiência*, *Degravação Fonográfica*, *Síntese Probatória & Contraditório*, *Custódia Digital SHA-256*, *Corregedoria & Auditoria*).
- **Personalização Institucional**: Suporte completo a alternância e persistência de tema global/usuário (`DARK`, `LIGHT`, `SYSTEM`) e paleta de cores de destaque institucionais (`system.accent_color`) nas páginas de tela cheia de Configuração Administrativa (`/config`) e Preferências (`/settings`).

## Evidence on Hand

- **Acervo Real de Gravações Audiovisuais**: 9 gravações reais de audiências judiciais e sessões de conciliação em `data/hearings/` (variando de 1 minuto a 10 horas / 1 GB), integralmente degravadas em `open_judy_db` (`17.961` segmentos sincronizados e `197` blocos multimodais) e analisadas (`26` contradições mapeadas).
- **Benchmark Acústico Ground-Truth**: Dataset público `facebook/multilingual_librispeech` (split `test` em português) em `notebooks/datasets/ground_truth_sync/ground_truth_manifest.json`, validando o alinhador acústico RMS + Viterbi DP.
- **Scripts Operacionais 100% via API REST**: `scripts/populate` e `scripts/reprocess_transcriptions` operando exclusivamente sobre os endpoints HTTP REST dos microsserviços.

## Product Principles

1. **Verdade Probatória Acima de Tudo**: Nenhum dado processual, número CNJ, participante ou magistrado pode ser inventado, inferido por fallback enganoso ou mocado; a ausência de vínculo ou de identificação nominal deve ser declarada com transparência (`Sem processo vinculado` / `—`).
2. **Supervisão Humana Inegociável (Res. CNJ nº 332/2020)**: Toda síntese, detecção de contradição ou minuta gerada por IA é instrumento de assessoria submetido à verificação na fonte (clique para ouvir/ver o trecho exato no vídeo ou ler a página do PDF) e à homologação do Magistrado.
3. **Rastreabilidade e Custódia Forense**: Todo artefato — vídeo, bloco transcrito, análise de IA ou documento PDF — carrega metadados de integridade (SHA-256, versão do prompt, versão do pipeline, carimbos de tempo de início/fim e trilha de fila no RabbitMQ).
4. **Densidade Informacional Calma e Funcional**: Interfaces de tela cheia, sem barras duplicadas ou rótulos redundantes, projetadas para leitura intensiva de autos, tabelas densas e inspeção lado a lado de mídia e texto.

## Accessibility & Inclusion

- Conformidade **WCAG AA** obrigatória tanto no modo **Escuro (`dark`)** quanto no modo **Claro (`light`)**, garantindo contraste mínimo de `4.5:1` para textos operacionais, tamanho mínimo de fonte de `11px`, alvos de toque/clique acessíveis (`>= 36px`), suporte a `prefers-reduced-motion` e navegação clara por teclado.
