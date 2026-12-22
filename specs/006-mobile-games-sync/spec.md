# Feature Specification: Sincronização de Jogos Terapêuticos no Aplicativo Mobile

**Feature Branch**: `006-mobile-games-sync`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Sincronizar os jogos da plataforma FonoGames para o aplicativo mobile (Flutter), garantindo paridade pedagógica, respeito estrito ao plano terapêutico do paciente, telemetria remota e acompanhamento de progresso."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Catálogo Real de Jogos Liberados no Mobile (Priority: P1)

Como paciente (ou usuário autônomo) autenticado no aplicativo mobile, quero visualizar na aba **Jogos** exclusivamente os jogos reais disponíveis para a minha conta, substituindo a tela provisória atual, para escolher uma atividade e iniciar meu treino fonoaudiológico no celular.

**Why this priority**: É a porta de entrada obrigatória de todo o uso terapêutico no celular. Sem a listagem real e segura do catálogo — respeitando estritamente o plano terapêutico do paciente — nenhuma atividade pode ser iniciada.

**Independent Test**: Pode ser testada isoladamente autenticando uma conta de paciente com 1 jogo liberado, uma conta de paciente sem jogos liberados e uma conta autônoma, verificando que cada perfil visualiza exatamente os jogos permitidos (e nenhum jogo fictício ou não prescrito), além de validar carregamento, estado vazio, erro com nova tentativa e atualização manual (pull-to-refresh).

**Acceptance Scenarios**:

1. **Given** um paciente autenticado que possui apenas o jogo "Associação Som-Imagem" liberado em seu plano terapêutico ativo, **When** ele abre a aba Jogos no aplicativo mobile, **Then** o aplicativo exibe somente o cartão do jogo "Associação Som-Imagem" com título, categoria, capa (ou ícone temático), quantidade de níveis e ação para abrir, sem exibir jogos fictícios nem jogos não prescritos.
2. **Given** um paciente autenticado cujo fonoaudiólogo ainda não liberou nenhum jogo no plano terapêutico ativo, **When** ele abre a aba Jogos, **Then** o aplicativo exibe um estado vazio acolhedor explicando que assim que o fonoaudiólogo prescrever uma atividade ela aparecerá ali, com opção de atualizar a lista.
3. **Given** um usuário autônomo autenticado, **When** ele abre a aba Jogos, **Then** o aplicativo exibe todos os jogos ativos do catálogo da plataforma.
4. **Given** uma falha temporária de conexão ao carregar o catálogo, **When** o usuário abre a aba Jogos, **Then** o aplicativo exibe uma mensagem clara de erro com botão de "Tentar novamente" que recarrega a lista ao ser acionado.

---

### User Story 2 - Execução do Jogo "Associação Som-Imagem" com Paridade Pedagógica (Priority: P1)

Como paciente ou usuário autônomo no aplicativo mobile, quero selecionar um nível disponível e jogar o jogo **Associação Som-Imagem** com áudio do estímulo, botão para repetir o som, alternativas visuais acessíveis e feedback acolhedor, com exatamente as mesmas regras pedagógicas da plataforma web.

**Why this priority**: "Associação Som-Imagem" é o jogo baseline da plataforma listado na fila oficial de sincronização mobile. Entregar sua jogabilidade completa no celular desbloqueia o treino doméstico real pelo paciente.

**Independent Test**: Pode ser testada isoladamente abrindo o jogo a partir do catálogo, selecionando o Nível 1, ouvindo o estímulo sonoro, testando um erro (permanecendo na mesma rodada sem punição), testando o acerto (avançando para a próxima rodada até o resumo final) e verificando o desbloqueio sequencial do Nível 2 para o perfil paciente.

**Acceptance Scenarios**:

1. **Given** um paciente na tela de detalhes do jogo "Associação Som-Imagem" que ainda não concluiu o Nível 1, **When** ele visualiza a lista de níveis, **Then** o Nível 1 aparece desbloqueado e os níveis seguintes aparecem bloqueados com indicação clara de que é necessário concluir o nível anterior.
2. **Given** um usuário autônomo na tela de detalhes do jogo "Associação Som-Imagem", **When** ele visualiza a lista de níveis, **Then** todos os níveis ativos aparecem desbloqueados para prática livre.
3. **Given** um usuário jogando uma rodada de "Associação Som-Imagem", **When** a rodada inicia, **Then** o estímulo sonoro é reproduzido automaticamente, a ordem das rodadas e das opções visuais é embaralhada, e existe um botão destacado para repetir o áudio quantas vezes desejar, além de legenda/alternativa visual acessível caso o áudio falhe ou esteja mudo.
4. **Given** um usuário em uma rodada ativa, **When** ele toca em uma opção incorreta, **Then** recebe feedback visual e sonoro acolhedor (não punitivo), permanece na mesma rodada e pode ouvir novamente o estímulo e tentar outra opção até acertar.
5. **Given** um usuário em uma rodada ativa, **When** ele toca na opção correta, **Then** recebe feedback positivo imediato e avança automaticamente para a próxima rodada após breve pausa, exibindo ao final da última rodada a tela de resumo com acertos, total de tentativas, taxa de acerto, tempo total e opção de jogar novamente ou avançar para o próximo nível desbloqueado.
6. **Given** um paciente que tenta acessar um jogo não liberado em seu plano terapêutico (por exemplo, após revogação pelo fonoaudiólogo enquanto o app estava aberto), **When** tenta abrir detalhes ou iniciar sessão, **Then** o acesso é bloqueado com mensagem clara e o catálogo é atualizado.

---

### User Story 3 - Telemetria Clínica, Controle de Sessão e Saída Segura (Priority: P2)

Como fonoaudiólogo que acompanha o paciente à distância e como paciente que treina em casa, quero que cada partida no celular registre início, cada tentativa individual (acerto, erro e tempo de reação) e encerramento (concluída ou abandonada) com origem de prática doméstica/remota, garantindo que sair no meio do jogo peça confirmação e não perca o histórico já realizado.

**Why this priority**: O valor clínico da FonoGames depende de as métricas das práticas domésticas chegarem com fidelidade ao prontuário do paciente, com os mesmos indicadores registrados na web.

**Independent Test**: Pode ser testada iniciando uma partida no mobile, realizando tentativas corretas e incorretas, concluindo a sessão (ou abandonando após confirmação) e verificando no histórico que a sessão foi gravada com status correto, origem de prática remota e contagens exatas de acertos, erros, taxa de acerto e tempo.

**Acceptance Scenarios**:

1. **Given** um usuário que inicia um nível de um jogo no mobile, **When** ele seleciona opções ao longo das rodadas, **Then** cada tentativa (correta ou incorreta) é registrada individualmente com número da rodada, ordem sequencial, estímulo, opção escolhida, resultado e tempo de reação.
2. **Given** um usuário no meio de uma partida ativa, **When** ele aciona o botão de sair ou o botão voltar do aparelho, **Then** o aplicativo exibe um diálogo de confirmação informando que o progresso parcial será salvo como sessão interrompida; se confirmar, encerra a sessão como abandonada e retorna à tela anterior; se cancelar, continua a partida sem perda de estado.
3. **Given** um usuário que conclui a última rodada da partida, **When** o encerramento é finalizado com sucesso, **Then** a sessão é marcada como concluída, os indicadores finais (acertos, erros, total de tentativas, taxa de acerto percentual e duração) são exibidos no resumo e o próximo nível (para pacientes) fica imediatamente disponível.
4. **Given** uma oscilação de rede ao registrar uma tentativa ou encerrar a sessão, **When** ocorre falha de envio, **Then** o aplicativo informa o usuário de forma clara sem travar a interface e oferece nova tentativa para concluir o envio do resultado.

---

### User Story 4 - Aba de Progresso com Histórico Real de Sessões (Priority: P3)

Como paciente ou usuário autônomo no aplicativo mobile, quero visualizar na aba **Progresso** o meu histórico real de práticas realizadas (tanto no celular quanto na web), com nome do jogo, nível, status, taxa de acerto, duração e data, substituindo a tela estática atual.

**Why this priority**: Fecha o ciclo motivacional do paciente no aplicativo, permitindo que ele (ou seu responsável) acompanhe sua própria evolução e comprove que os treinos estão sendo registrados.

**Independent Test**: Pode ser testada após concluir ou abandonar ao menos uma partida, abrindo a aba Progresso e verificando o resumo de métricas recentes e a lista cronológica de sessões, além dos estados de carregamento, vazio (para usuário sem partidas) e erro com retry.

**Acceptance Scenarios**:

1. **Given** um usuário que já concluiu uma ou mais partidas, **When** ele acessa a aba Progresso, **Then** o aplicativo exibe um resumo de evolução (sessões concluídas, média de acertos) e a lista ordenada da prática mais recente para a mais antiga, mostrando nome do jogo, nível, status (Concluída ou Interrompida), taxa de acerto, duração e data/hora.
2. **Given** um usuário que acabou de concluir uma partida na aba Jogos, **When** ele alterna para a aba Progresso, **Then** a partida recém-finalizada aparece atualizada na lista sem precisar encerrar e reabrir o aplicativo.
3. **Given** um usuário sem nenhuma prática registrada, **When** ele acessa a aba Progresso, **Then** o aplicativo exibe o estado vazio acolhedor incentivando a realizar sua primeira atividade.

---

### Edge Cases

- **Mídia indisponível ou lenta**: Quando a imagem de uma opção ou capa falhar ao carregar, exibir um placeholder visual limpo com o rótulo legível da opção; quando o áudio do estímulo falhar, exibir aviso discreto com botão para tentar reproduzir novamente e garantir que o rótulo textual acessível permita continuar ou sair da rodada.
- **Mudança de ciclo de vida do app (segundo plano / ligação)**: Se o usuário minimizar o aplicativo durante uma rodada, pausar o áudio em reprodução para não tocar em segundo plano e manter o estado atual da rodada ao retornar (respeitando o timeout de inatividade de 30 minutos já existente).
- **Toques rápidos repetidos**: Durante a breve transição após um acerto, ignorar toques adicionais nas opções para impedir registro duplicado de tentativas ou salto de rodadas.
- **Revogação de jogo pelo fonoaudiólogo**: Se o profissional remover um jogo do plano terapêutico do paciente enquanto a lista antiga estava em tela, ao tentar abrir o jogo o aplicativo deve bloquear o acesso com feedback claro e recarregar o catálogo.
- **Jogos futuros sem engine mobile pronta**: Se o catálogo retornar um jogo cuja mecânica ou formato ainda não possui implementação nativa no aplicativo mobile, exibir aviso informativo ("Disponível em breve no aplicativo") em vez de falhar ou travar ao tocar no cartão.
- **Acessibilidade e redução de movimento**: Garantir áreas de toque confortáveis (mínimo de 48x48dp), descrições para leitores de tela em todos os controles e cartões, e reduzir/desativar animações decorativas quando o dispositivo estiver com a preferência de redução de movimento ativada.
- **Controle de efeitos sonoros**: Permitir silenciar/ativar efeitos sonoros de feedback (acerto/erro/conclusão) sem bloquear a reprodução do áudio do estímulo fonoaudiológico da rodada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O aplicativo mobile MUST substituir a tela provisória da aba Jogos por uma listagem dinâmica alimentada pelo catálogo oficial do usuário autenticado, respeitando rigorosamente o perfil de acesso: contas de paciente visualizam exclusivamente jogos ativos liberados em seu plano terapêutico ativo; contas autônomas visualizam todos os jogos ativos da plataforma.
- **FR-002**: O aplicativo mobile MUST nunca exibir jogos fictícios, pré-cadastrados localmente ou fora do catálogo autorizado para o usuário autenticado.
- **FR-003**: Toda tela de listagem ou detalhamento que consome dados remotos (catálogo de jogos, detalhes do jogo/níveis e histórico de progresso) MUST tratar explicitamente os estados de carregamento, estado vazio acolhedor, erro com ação de tentar novamente e atualização sob demanda.
- **FR-004**: O aplicativo mobile MUST apresentar os detalhes do jogo selecionado e seus níveis ordenados, aplicando desbloqueio sequencial para o perfil paciente (apenas Nível 1 aberto inicialmente; nível seguinte liberado após concluir o anterior) e acesso livre a todos os níveis para o perfil autônomo.
- **FR-005**: O aplicativo mobile MUST implementar a engine do jogo "Associação Som-Imagem" com paridade integral às regras pedagógicas da plataforma web: embaralhamento de rodadas e opções a cada partida, reprodução automática do estímulo sonoro ao iniciar cada rodada, botão dedicado para repetir o áudio sem limite, suporte visual/textual acessível para cada opção e regra "tentar até acertar" sem punição em caso de erro.
- **FR-006**: O aplicativo mobile MUST fornecer feedback visual e sonoro acolhedor para acerto, erro e conclusão de nível, permitindo ao usuário silenciar os efeitos sonoros de feedback sem afetar o áudio do estímulo terapêutico.
- **FR-007**: O aplicativo mobile MUST registrar o ciclo completo de telemetria de cada partida: abertura de sessão ao iniciar o nível, registro individual de cada tentativa (ordem sequencial, rodada, estímulo, opção selecionada, acerto/erro e tempo de reação) e encerramento da sessão (concluída ou abandonada) com identificação de origem remota/doméstica.
- **FR-008**: O aplicativo mobile MUST interceptar a saída intencional ou via botão voltar do dispositivo durante uma partida em andamento, exigindo confirmação do usuário antes de encerrar a sessão como abandonada.
- **FR-009**: Ao concluir a última rodada de um nível, o aplicativo mobile MUST exibir uma tela de resumo da sessão com taxa de acerto percentual, quantidade de acertos, total de tentativas, duração total e ações para jogar novamente, avançar ao próximo nível disponível ou voltar ao catálogo.
- **FR-010**: O aplicativo mobile MUST substituir a tela estática da aba Progresso pelo histórico real de sessões do usuário autenticado, exibindo resumo de desempenho e lista cronológica de práticas com atualização automática após o encerramento de novas partidas.
- **FR-011**: O aplicativo mobile MUST tratar graciosamente jogos ativos cujo formato de execução ainda não seja suportado nativamente no celular, exibindo orientação amigável sem encerramento inesperado.
- **FR-012**: Todas as telas e interações de jogos no mobile MUST seguir a identidade visual oficial da plataforma (sem propagandas ou menções a anúncios), respeitar alvos de toque mínimos de 48x48dp, fornecer rótulos semânticos para leitores de tela e respeitar a preferência de redução de animações do sistema.
- **FR-013**: O registro de paridade de jogos Web ↔ Mobile MUST ser atualizado após a conclusão da implementação da engine baseline ("Associação Som-Imagem") no aplicativo mobile.

### Key Entities

- **Jogo do Catálogo**: Representa uma atividade terapêutica disponível para o usuário, contendo identificador único, slug, nome, descrição, categoria, tipo de mecânica, tipo de execução, tema visual, imagem de capa e quantidade de níveis ativos.
- **Nível de Jogo**: Representa um estágio de dificuldade dentro de um jogo, contendo número sequencial, título, rótulo de dificuldade, configuração das rodadas (estímulos sonoros, opções visuais e resposta correta) e indicadores de desbloqueio e conclusão para o usuário atual.
- **Sessão de Jogo**: Representa uma partida iniciada em um nível específico de um jogo, contendo status (em andamento, concluída ou abandonada), origem da prática (remota/doméstica), data/hora de início e término, duração total e indicadores consolidados (total de tentativas, acertos, erros e taxa de acerto percentual).
- **Tentativa de Rodada**: Representa uma resposta individual do usuário durante uma rodada de uma sessão, contendo ordem sequencial, número da rodada, identificador e rótulo do estímulo, identificador e rótulo da opção selecionada, resultado (acerto ou erro) e tempo de reação em milissegundos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos jogos exibidos na aba Jogos para contas de paciente correspondem exclusivamente aos jogos liberados no plano terapêutico ativo, com zero exibição de jogos fictícios ou não autorizados.
- **SC-002**: Um paciente consegue selecionar um jogo liberado, concluir integralmente um nível de "Associação Som-Imagem" e visualizar o resumo final de desempenho em menos de 3 minutos em condições normais de uso.
- **SC-003**: 100% das tentativas realizadas (corretas e incorretas) e o status final (concluída ou abandonada) de cada partida executada no mobile aparecem refletidos na aba Progresso e disponíveis no acompanhamento clínico imediatamente após o término da sessão.
- **SC-004**: 100% das regras pedagógicas do jogo "Associação Som-Imagem" (embaralhamento, repetição ilimitada do estímulo sonoro, regra "tentar até acertar", desbloqueio sequencial de níveis para paciente e feedback acolhedor) comportam-se em paridade exata com a versão web.
- **SC-005**: Todas as telas do fluxo de jogos e progresso atingem 100% de cobertura dos 3 estados assíncronos (carregamento, vazio e erro com recuperação) e conformidade com os critérios de acessibilidade móvel (alvos de toque >= 48x48dp, rótulos semânticos e suporte a redução de movimento).

## Assumptions

- A autenticação de contas `PACIENTE` e `AUTONOMO`, a sessão segura e o shell com abas (Jogos, Progresso e Perfil) entregues na especificação `004-mobile-patient-auth` já estão operacionais e serão reutilizados sem alterações no fluxo de login.
- Os usuários possuem conectividade com a internet durante a execução das partidas para carregar catálogo, níveis, mídias e registrar telemetria em tempo real (modo offline completo com fila local de sincronização posterior fica fora do escopo desta entrega).
- O escopo desta entrega cobre a infraestrutura de catálogo, seleção de níveis, runner de sessões, histórico/progresso e a engine nativa do jogo baseline atualmente ativo na plataforma (**Associação Som-Imagem**); jogos futuros com novas mecânicas serão adicionados incrementalmente sobre essa arquitetura extensível.
- A origem de sessão para pacientes autenticados no mobile já é determinada pelo servidor com base no perfil autenticado (`CASA_REMOTO` para paciente e `AUTONOMO` para conta autônoma).
- Notificações locais e push remotas (estilo Duolingo) não fazem parte desta especificação e serão tratadas em especificação dedicada após o fluxo central de jogos estar operacional.
