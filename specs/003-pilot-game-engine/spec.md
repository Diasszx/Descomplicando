# Feature Specification: Motor de Jogos e Jogo Piloto (Associação Som-Imagem)

**Feature Branch**: `003-pilot-game-engine`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "Implementar a arquitetura base de execução de jogos terapêuticos da FonoGames (preparada para jogos internos e futuros jogos externos), com catálogo de jogos, seleção de contexto clínico do paciente com banner fixo, jogo piloto completo de Associação Som-Imagem com áudios pré-gravados hospedados em serviço externo gratuito, liberação por jogo inteiro na prescrição e telemetria detalhada por tentativa/estímulo com registro de sessões abandonadas."

## Clarifications

### Session 2026-12-06

- Q: Quando o usuário escolhe a figura errada em uma rodada do jogo Associação Som-Imagem, o jogo deve permitir novas tentativas na mesma rodada até acertar ou avançar imediatamente para a próxima rodada? → A: Tentar até acertar na mesma rodada (feedback gentil de erro, áudio disponível para repetição, cada escolha errada e o acerto final registrados como tentativas individuais, avançando apenas após o acerto).
- Q: Para esta entrega (`003`), o gerenciamento administrativo de jogos/níveis e o cadastro de pacientes/prescrições devem incluir telas completas de cadastro na interface, ou a interface deve focar apenas no fluxo de jogar (catálogo, alternador de contexto, jogo piloto e histórico) usando dados iniciais e operações administrativas? → A: Foco no fluxo de jogos na interface (Catálogo, Seletor de Paciente com banner, Jogo Piloto e Histórico básico de sessões); matriz terapêutica, jogos/níveis e prescrição inicial são populados por carga inicial e suportados por operações administrativas, deixando telas completas de cadastro para entregas dedicadas.
- Q: Ao abrir um jogo liberado, todos os níveis devem ficar disponíveis para seleção livre desde o início ou os níveis seguintes devem ser desbloqueados apenas após concluir o nível anterior? → A: Desbloqueio sequencial para Paciente (começa no nível 1 e desbloqueia o próximo ao concluir o nível anterior); seleção livre de qualquer nível para Profissional (inclusive em atendimento presencial com paciente selecionado) e Autônomo.
- Q: Qual deve ser a estrutura de níveis, quantidade de opções visuais por rodada e comportamento de embaralhamento no jogo piloto Associação Som-Imagem? → A: 3 níveis progressivos com 5 rodadas cada (Nível 1: 2 opções visuais, Nível 2: 3 opções visuais, Nível 3: 4 opções visuais), embaralhando tanto a ordem das rodadas quanto a posição das figuras a cada partida.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Executar Jogo Piloto de Associação Som-Imagem com Telemetria por Tentativa (Priority: P1)

Um usuário autônomo ou fonoaudiólogo em modo de teste livre acessa o catálogo de jogos, escolhe o jogo piloto **Associação Som-Imagem**, seleciona um nível e joga uma partida completa ouvindo os áudios pré-gravados e escolhendo a figura correspondente a cada estímulo. Ao longo da partida, o sistema registra silenciosamente cada tentativa individual (estímulo apresentado, opção escolhida, acerto ou erro e tempo de resposta) e, ao concluir, apresenta o resumo lúdico de desempenho e persiste os dados completos da sessão.

**Why this priority**: É o fluxo central que valida toda a cadeia de valor do produto — catálogo visual, reprodução de áudio pré-gravado, execução do motor de jogo, captura granular de telemetria por estímulo e resumo de encerramento — antes de escalar para novos jogos.

**Independent Test**: Pode ser testado de forma independente acessando o catálogo com uma conta autônoma ou profissional (sem paciente selecionado), iniciando o jogo piloto, respondendo a todas as rodadas de um nível e verificando se a tela de conclusão exibe o desempenho correto e se a sessão concluída e cada tentativa individual ficaram registradas no histórico.

**Acceptance Scenarios**:

1. **Given** um usuário autenticado com acesso ao catálogo completo (Autônomo ou Profissional sem paciente selecionado), **When** ele abre o catálogo de jogos, **Then** visualiza o card temático do jogo piloto com categoria, quantidade de níveis/exercícios e ação clara de iniciar.
2. **Given** o usuário iniciou o nível 1 do jogo Associação Som-Imagem, **When** uma rodada começa, **Then** o estímulo sonoro pré-gravado é reproduzido (com botão visível para repetir o áudio) e as opções visuais clicáveis são exibidas com feedback imediato de acerto ou erro após a escolha.
3. **Given** o usuário responde todas as rodadas do nível até o final, **When** a última rodada é concluída, **Then** a sessão é marcada como concluída, todas as tentativas individuais ficam registradas com ordem, estímulo, resposta, acerto/erro e tempo de reação, e o usuário vê o resumo da partida com opção de jogar novamente ou voltar ao catálogo.

---

### User Story 2 - Atendimento Clínico com Context Switcher e Banner Fixo (Priority: P1)

Um fonoaudiólogo seleciona um de seus pacientes ativos para iniciar um atendimento presencial na clínica. A partir desse momento, um banner fixo indicando o paciente em atendimento permanece visível tanto no catálogo quanto durante toda a execução do jogo. Quando o profissional executa o jogo piloto com a criança, a sessão e todas as tentativas são gravadas diretamente no prontuário daquele paciente (com origem de atendimento presencial), sem misturar com o perfil de testes do profissional nem permitir acesso a pacientes de outros profissionais.

**Why this priority**: A separação rigorosa entre modo de teste livre e prontuário clínico do paciente é uma regra crítica de segurança, privacidade e utilidade clínica na FonoGames.

**Independent Test**: Pode ser testado selecionando um paciente da carteira do profissional, confirmando a exibição contínua do banner fixo no catálogo e dentro do jogo, jogando uma partida e verificando que o registro foi salvo no prontuário do paciente selecionado com origem presencial, e não no perfil de testes do profissional.

**Acceptance Scenarios**:

1. **Given** um fonoaudiólogo autenticado sem paciente selecionado, **When** ele executa o jogo piloto, **Then** nenhum banner de atendimento é exibido e a sessão é gravada no seu perfil próprio de testes.
2. **Given** um fonoaudiólogo selecionou um paciente de sua carteira ativa, **When** ele navega para o catálogo e inicia o jogo piloto, **Then** um banner fixo exibe continuamente o nome do paciente em atendimento (com opção de encerrar/trocar contexto fora da partida) e a sessão é gravada no prontuário desse paciente com origem presencial.
3. **Given** uma tentativa de iniciar ou gravar sessão vinculada a um paciente que não pertence à carteira ativa do fonoaudiólogo autenticado, **When** a operação é submetida, **Then** o sistema bloqueia a operação e impede qualquer leitura ou gravação cruzada.

---

### User Story 3 - Registro Automático de Sessão Abandonada (Priority: P2)

Durante uma partida, o usuário fecha a aba do navegador, navega para fora da tela ou clica em sair antes de concluir todas as rodadas. O sistema detecta a interrupção, registra a sessão com status **Abandonada** e preserva todas as tentativas já realizadas até o momento da desistência, garantindo fidelidade clínica sem perda de dados parciais.

**Why this priority**: Em atendimentos infantis e uso domiciliar, interrupções no meio da atividade são frequentes; saber que uma criança abandonou um nível após errar estímulos específicos é um dado clínico valioso.

**Independent Test**: Pode ser testado iniciando uma partida, respondendo parcialmente (por exemplo, 2 de 5 rodadas) e acionando o botão de sair ou fechando a página; em seguida, verificar que a sessão consta como abandonada com as 2 tentativas preservadas.

**Acceptance Scenarios**:

1. **Given** uma partida em andamento com pelo menos uma tentativa realizada, **When** o usuário aciona a saída voluntária do jogo e confirma o encerramento, **Then** a sessão é finalizada com status Abandonada e as tentativas já respondidas ficam salvas.
2. **Given** uma partida em andamento, **When** o navegador ou aba é fechado inesperadamente antes da conclusão, **Then** o sistema registra o encerramento da sessão como Abandonada preservando as tentativas já enviadas até aquele momento.

---

### User Story 4 - Acesso Restrito por Prescrição de Jogo Inteiro para o Paciente (Priority: P2)

Um paciente faz login em casa com suas credenciais. Ele visualiza no seu catálogo exclusivamente os jogos inteiros que foram liberados pelo seu fonoaudiólogo no plano terapêutico ativo, progredindo sequencialmente pelos níveis (inicia no nível 1 e desbloqueia o próximo nível ao concluir o anterior). Jogos não liberados não aparecem no catálogo e não podem ser abertos mesmo por acesso direto ao endereço do jogo. As partidas realizadas pelo paciente em casa são registradas em seu prontuário com origem domiciliar.

**Why this priority**: Garante a regra de negócio de controle terapêutico do profissional sobre o treino domiciliar e protege a experiência infantil mantendo apenas atividades adequadas ao plano.

**Independent Test**: Pode ser testado com uma conta de paciente que possua o jogo piloto liberado (e outro jogo não liberado), verificando que apenas o jogo liberado aparece, o nível 2 permanece bloqueado até a conclusão do nível 1, tentativas de abrir jogo não liberado são bloqueadas e as sessões salvam com origem domiciliar.

**Acceptance Scenarios**:

1. **Given** um paciente com o jogo piloto liberado em seu plano terapêutico ativo, **When** ele acessa seu catálogo e abre o jogo pela primeira vez, **Then** visualiza apenas os jogos liberados, inicia pelo nível 1 com os níveis seguintes bloqueados até concluir o anterior e grava as sessões com origem domiciliar.
2. **Given** um paciente sem o jogo piloto liberado em seu plano ativo, **When** ele acessa seu catálogo ou tenta abrir diretamente o jogo piloto, **Then** o catálogo exibe um estado vazio orientativo e o acesso direto ao jogo é negado.

---

### User Story 5 - Gestão Administrativa de Conteúdo e Suporte a Jogos Internos e Futuros Externos (Priority: P3)

Um administrador disponibiliza e atualiza os metadados do jogo, seus vínculos com a matriz terapêutica (área, habilidade, objetivo e exercício) e a configuração dos níveis com referências relativas aos arquivos de áudio e imagem hospedados em serviço externo, por meio de operações administrativas e carga inicial de dados (sem necessidade de telas completas de cadastro nesta entrega). A estrutura de catálogo e execução já diferencia jogos internos da plataforma e futuros jogos externos embutidos, permitindo evoluir o catálogo sem refazer o fluxo de sessões e telemetria.

**Why this priority**: Sustenta o crescimento ordenado do catálogo após a validação do jogo piloto, sem criar dívida estrutural nem depender de um único provedor de mídia ou formato de jogo.

**Independent Test**: Pode ser testado cadastrando ou atualizando um nível do jogo piloto com novos estímulos e referências de mídia relativas, verificando que o jogo passa a carregar os novos estímulos corretamente sem alteração manual de fluxo.

**Acceptance Scenarios**:

1. **Given** um administrador autenticado, **When** ele vincula um jogo a exercícios da matriz terapêutica e configura níveis com caminhos relativos de áudio e imagem, **Then** o jogo aparece corretamente categorizado no catálogo e carrega os recursos de mídia a partir do endereço base configurado.
2. **Given** um jogo cadastrado com tipo de execução interna, **When** o usuário clica em jogar, **Then** o executor unificado carrega o jogo correspondente mantendo o mesmo fluxo de banner clínico, controle de sessão e telemetria.

---

### Edge Cases

- **Falha ao carregar áudio ou imagem externa**: Se um arquivo de áudio ou imagem hospedado externamente falhar ao carregar, o jogo exibe feedback claro e permite tentar recarregar o recurso ou avançar/encerrar sem travar a interface.
- **Bloqueio de autoplay de áudio pelo navegador**: Como navegadores bloqueiam reprodução automática sem interação prévia, o início da partida e o botão de repetir áudio garantem disparo a partir de gesto explícito do usuário.
- **Duplo clique rápido em opções da rodada**: Cliques repetidos durante a transição de feedback de uma rodada não devem registrar tentativas duplicadas para o mesmo estímulo.
- **Perda temporária de conexão durante a partida**: Se houver falha de rede ao registrar uma tentativa ou encerrar a sessão, o usuário recebe aviso claro com opção de tentar novamente sem perder silenciosamente o estado da partida concluída.
- **Abandono com zero tentativas**: Se o usuário abrir o jogo e sair antes de responder qualquer rodada, a sessão ainda é encerrada como Abandonada com zero tentativas e taxa de acerto zero (sem erro de divisão por zero).
- **Paciente inativo ou removido do plano durante o uso**: Se o plano do paciente for pausado ou desativado, novas partidas desse jogo são bloqueadas na inicialização.
- **Navegação por teclado e acessibilidade**: Todas as opções visuais, botão de reproduzir áudio e ações de sair/continuar devem ser operáveis via teclado com foco visível e rótulos acessíveis.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST disponibilizar um catálogo de jogos apresentando cards temáticos com título, categoria terapêutica, quantidade de níveis/atividades e ação de iniciar, exibindo obrigatoriamente estados visuais distintos para carregamento, lista vazia e erro com opção de nova tentativa.
- **FR-002**: O sistema MUST restringir a visualização e execução de jogos para o perfil Paciente exclusivamente aos jogos inteiros liberados em seu plano terapêutico ativo, aplicando desbloqueio sequencial de níveis (nível 1 liberado inicialmente e nível seguinte desbloqueado após a conclusão do nível anterior, validado também ao iniciar a sessão).
- **FR-003**: O sistema MUST permitir que os perfis Profissional (tanto em teste livre quanto em atendimento presencial com paciente selecionado) e Autônomo acessem e executem livremente todo o catálogo de jogos ativos e selecionem qualquer nível sem bloqueio sequencial.
- **FR-004**: O sistema MUST disponibilizar um executor unificado de partidas que gerencie de forma centralizada o ciclo de vida da sessão (início, registro de tentativas, conclusão e abandono), preparado para suportar jogos internos da plataforma e futuros jogos externos sob o mesmo contrato de eventos.
- **FR-005**: O sistema MUST implementar o jogo piloto completo **Associação Som-Imagem**, contendo 3 níveis progressivos com 5 rodadas cada (Nível 1 com 2 opções visuais, Nível 2 com 3 opções visuais e Nível 3 com 4 opções visuais), embaralhamento da ordem das rodadas e da posição das figuras a cada partida, reprodução de áudio pré-gravado (com botão de repetição), feedback imediato de acerto/erro permitindo novas tentativas na mesma rodada até acertar (com o áudio mantido disponível para repetição e avanço apenas após o acerto) e tela de resumo ao final da fase.
- **FR-006**: O sistema MUST carregar os arquivos de áudio e imagem dos jogos a partir de caminhos relativos configurados nos níveis, combinados com um endereço base de mídia configurável, permitindo trocar o serviço de hospedagem externa sem alterar os registros dos jogos.
- **FR-007**: O sistema MUST criar uma sessão de jogo no início da partida com status inicial `Em Andamento`, registrando data/hora de início, jogo, nível, perfil executante e origem (`Clínica Presencial`, `Casa Remoto` ou `Teste Profissional/Autônomo`).
- **FR-008**: O sistema MUST registrar cada tentativa individual realizada durante a partida (incluindo cada escolha incorreta e o acerto final dentro da mesma rodada), armazenando obrigatoriamente: ordem da tentativa, identificador/rótulo do estímulo apresentado, opção selecionada pelo usuário, indicador de acerto ou erro e tempo de reação em milissegundos.
- **FR-009**: Ao concluir todas as rodadas de um nível, o sistema MUST atualizar a sessão para o status `Concluída`, registrar data/hora de término e consolidar total de acertos, total de erros, total de tentativas, duração total e taxa de acerto percentual.
- **FR-010**: Quando o usuário sair voluntariamente no meio da partida ou fechar a página/aba antes de concluir o nível, o sistema MUST encerrar a sessão com status `Abandonada`, preservando todas as tentativas já realizadas até o momento da interrupção.
- **FR-011**: Quando um fonoaudiólogo tiver um paciente selecionado no alternador de contexto, o sistema MUST exibir um banner fixo identificando o paciente em atendimento tanto no catálogo quanto durante toda a execução da partida, e gravar a sessão no prontuário desse paciente com origem presencial.
- **FR-012**: O sistema MUST validar no servidor que o paciente associado a uma sessão presencial pertence comprovadamente à carteira ativa do profissional autenticado, rejeitando qualquer tentativa de acesso ou gravação cruzada.
- **FR-013**: O sistema MUST garantir que nenhuma tela do catálogo ou do jogo exiba anúncios de terceiros ou mensagens promocionais sobre remoção de anúncios, mantendo conformidade integral com acessibilidade (operação por teclado, foco visível e contraste adequado).
- **FR-014**: O sistema MUST preservar registros clínicos de sessões e planos por meio de exclusão lógica, impedindo perda definitiva do histórico terapêutico do paciente.

### Key Entities *(include if feature involves data)*

- **Matriz Terapêutica (Área, Habilidade, Objetivo, Exercício)**: Hierarquia clínica que classifica os jogos por área de intervenção e objetivo fonoaudiológico, vinculada aos jogos em relação muitos-para-muitos.
- **Jogo**: Entidade do catálogo com identificador único de execução, título, descrição, categoria visual, tipo de mecânica, modo de execução (interno ou futuro externo) e status de ativação.
- **Nível de Jogo**: Fase configurável pertencente a um jogo, contendo número sequencial, rótulo de dificuldade e conjunto estruturado de rodadas/estímulos (com caminhos relativos de áudio e opções de imagem).
- **Prescrição / Plano Terapêutico**: Vínculo entre profissional, paciente e jogos inteiros liberados para uso domiciliar, com status de atividade.
- **Sessão de Jogo**: Registro de uma partida iniciada, contendo jogo, nível, contexto (paciente ou usuário autônomo/teste), origem da execução, status (`Em Andamento`, `Concluída`, `Abandonada`), horários de início/fim e métricas consolidadas.
- **Tentativa da Sessão**: Registro granular vinculado à sessão (muitas tentativas para uma sessão), contendo ordem, estímulo apresentado, resposta escolhida, resultado (acerto/erro) e tempo de reação.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue abrir o catálogo, iniciar o jogo piloto Associação Som-Imagem e concluir uma fase de 5 rodadas em menos de 3 minutos sem bloqueios de interface ou áudio.
- **SC-002**: 100% das partidas concluídas registram todas as tentativas individuais (estímulo, resposta, acerto/erro e tempo de reação) e os totais consolidados correspondem exatamente à soma das tentativas registradas.
- **SC-003**: Pelo menos 95% das interrupções voluntárias ou fechamentos de aba no meio da partida resultam na sessão registrada como `Abandonada` com as tentativas anteriores preservadas.
- **SC-004**: 100% das tentativas de acesso de pacientes a jogos não liberados em seu plano ativo e 100% das tentativas de gravação de sessão em pacientes de outros profissionais são bloqueadas.
- **SC-005**: O banner fixo de identificação do paciente em atendimento fica visível em 100% das telas do fluxo clínico (catálogo e partida) enquanto houver paciente selecionado, reduzindo a zero o risco de gravação silenciosa no prontuário errado.
- **SC-006**: Todas as interações essenciais do catálogo e do jogo piloto são completáveis exclusivamente via teclado com foco visível e feedback claro de estados de carregamento, vazio e erro.

## Assumptions

- **Plataforma inicial**: Este ciclo cobre exclusivamente a experiência Web; a adaptação dos jogos para o aplicativo Mobile fica fora do escopo desta entrega.
- **Sem captura de microfone no piloto**: Recursos de gravação ou reconhecimento de voz ficam fora do escopo do piloto para priorizar validação da arquitetura com áudios pré-gravados e reduzir riscos iniciais de privacidade.
- **Hospedagem de mídia externa gratuita**: Os arquivos de áudio e imagem do jogo piloto serão armazenados em serviço externo gratuito de objetos, acessados de forma desacoplada por endereço base configurável.
- **Escopo de catálogo inicial**: Apenas 1 jogo piloto completo (Associação Som-Imagem, com níveis progressivos) será entregue neste ciclo para validar a arquitetura ponta a ponta antes de produzir os demais jogos do catálogo.
- **Autenticação existente**: A autenticação de usuários, os quatro perfis de acesso e o controle de sessão por inatividade já implementados na plataforma serão reutilizados integralmente.
- **Fronteira de interface nesta entrega**: As telas web desta entrega concentram-se no fluxo de uso de jogos (Catálogo, Alternador de Contexto do paciente com banner fixo, Execução do Jogo Piloto e Histórico básico de sessões). Telas completas de cadastro de Matriz Terapêutica, Jogos/Níveis, Pacientes e Planos Terapêuticos ficam fora do escopo visual desta entrega, sendo atendidas por carga inicial de dados e operações administrativas para validação ponta a ponta.
