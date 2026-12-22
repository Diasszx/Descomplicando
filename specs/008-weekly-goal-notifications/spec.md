# Feature Specification: Metas Semanais e Notificações Push no Android

**Feature Branch**: `008-weekly-goal-notifications`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Agora preciso fazer a parte das notificações do sistema. O profissional deve conseguir cadastrar quantas vezes na semana o paciente precisa fazer o sistema deve fazer essas notificações. exemplo: 3x — PUSH (faltando 3): 'Vamos começar a meta da semana'; PUSH (faltando 2): 'Vamos continuar a meta da sua semana'; PUSH (faltando 1): 'Estamos quase terminando a meta'. As notificações aparecem no Android."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Configuração de Meta Semanal e Lembretes pelo Profissional (Priority: P1)

Como profissional fonoaudiólogo na plataforma web, quero configurar os dias da semana e o horário em que cada paciente deve praticar em casa — onde a quantidade de dias selecionados define automaticamente a meta semanal (por exemplo, marcar segunda, quarta e sexta define meta de 3x por semana às 18:00) — para estruturar a rotina terapêutica domiciliar sem precisar lembrar o paciente manualmente.

**Why this priority**: É o ponto de entrada de todo o fluxo. Sem o cadastro da meta semanal, dias e horário pelo profissional, não existe agenda de lembretes nem cálculo de progresso para o paciente.

**Independent Test**: Pode ser testado de forma independente acessando o cadastro ou edição de um paciente no painel do profissional, selecionando os dias da semana e o horário de lembrete, salvando e verificando que a configuração persiste e aparece corretamente na gestão de pacientes.

**Acceptance Scenarios**:

1. **Given** um profissional autenticado cadastrando ou editando um paciente sob sua responsabilidade, **When** ele seleciona os dias da semana (ex.: segunda, quarta e sexta) e informa um horário de lembrete (ex.: 18:00) e salva, **Then** o sistema registra a meta semanal do paciente como 3x por semana, associada aos dias e horário escolhidos.
2. **Given** um paciente que já possui meta semanal configurada, **When** o profissional altera os dias selecionados (ex.: de 3 para 4 dias) ou altera o horário, **Then** a nova meta semanal e o novo horário passam a valer imediatamente para os próximos lembretes e para o cálculo da semana corrente.
3. **Given** um paciente com meta semanal ativa, **When** o profissional desmarca todos os dias ou desativa a rotina de lembretes, **Then** o paciente deixa de ter meta semanal ativa e nenhum novo lembrete push é disparado até que uma nova rotina seja configurada.
4. **Given** um profissional tentando configurar ou visualizar a meta de um paciente que pertence a outro profissional, **When** a operação é solicitada, **Then** o sistema bloqueia o acesso, mantendo o isolamento clínico entre carteiras.

---

### User Story 2 - Disparo de Notificações Push Progressivas no Android (Priority: P1)

Como paciente (ou responsável legal) usando o aplicativo Android, quero receber notificações push nos dias e horários configurados pelo meu fonoaudiólogo com mensagens progressivas que reflitam quantas práticas ainda faltam na semana — além de uma mensagem de parabéns ao concluir a meta — para manter a motivação e a regularidade dos exercícios em casa.

**Why this priority**: Entrega o valor central do produto para o paciente: engajamento contínuo e adesão ao tratamento domiciliar com feedback contextual de progresso.

**Independent Test**: Pode ser testado de forma independente vinculando um dispositivo Android autenticado de um paciente com meta ativa (ex.: 3x na semana), simulando a chegada do dia/horário agendado em cada estágio (0/3, 1/3, 2/3 concluídos) e confirmando o recebimento das notificações com o texto correspondente, além do push de parabéns ao completar o 3º dia da semana.

**Acceptance Scenarios**:

1. **Given** um paciente com meta de 3x na semana (seg, qua, sex às 18:00), com notificações habilitadas no Android e 0 dias concluídos na semana atual, **When** chega segunda-feira às 18:00 e o paciente ainda não concluiu nenhuma sessão nesse dia, **Then** o sistema envia uma notificação push no Android com mensagem de início de semana (ex.: indicando que faltam 3 práticas para a meta da semana).
2. **Given** o mesmo paciente já concluiu 1 dia na semana atual (faltando 2 para a meta), **When** chega quarta-feira às 18:00 e ele ainda não jogou nesse dia, **Then** o sistema envia uma notificação push de continuidade indicando o progresso intermediário (faltam 2).
3. **Given** o mesmo paciente já concluiu 2 dias na semana atual (faltando 1 para a meta), **When** chega sexta-feira às 18:00 e ele ainda não jogou nesse dia, **Then** o sistema envia uma notificação push de reta final (ex.: indicando que falta apenas 1 prática para concluir a meta da semana).
4. **Given** um paciente que completa sua primeira sessão do dia em casa e, com esse dia, atinge o total da meta semanal (ex.: 3 de 3), **When** a sessão é finalizada, **Then** o sistema envia uma notificação/feedback de parabéns pela conclusão da meta semanal e não envia mais lembretes de pendência pelo restante daquela semana.
5. **Given** um paciente que recebe uma notificação push no Android, **When** ele toca na notificação, **Then** o aplicativo abre diretamente na tela inicial de jogos do paciente, pronto para iniciar a prática.

---

### User Story 3 - Regra de Contabilização Diária e Visualização da Meta no App Android (Priority: P2)

Como paciente (ou responsável legal) no aplicativo Android, quero visualizar claramente meu progresso na meta semanal (ex.: "1 de 3 dias concluídos na semana") e poder ativar ou desativar o recebimento de notificações no meu aparelho sem alterar a meta definida pelo fonoaudiólogo.

**Why this priority**: Dá transparência ao paciente sobre por que recebeu determinado lembrete, reforça o senso de conquista visual e garante respeito à autonomia de permissão de notificações no dispositivo.

**Independent Test**: Pode ser testado abrindo o app Android com um paciente que possui meta semanal, conferindo o indicador de progresso antes e depois de concluir 1 ou mais sessões no mesmo dia, e alternando o controle de ativar/desativar notificações do aparelho.

**Acceptance Scenarios**:

1. **Given** um paciente com meta semanal de 3x, **When** ele conclui 1 sessão de jogo em casa na segunda-feira, **Then** seu progresso semanal avança para 1 de 3 dias concluídos.
2. **Given** o mesmo paciente já concluiu 1 sessão na segunda-feira, **When** ele conclui uma segunda e uma terceira sessão ainda na mesma segunda-feira, **Then** o progresso semanal permanece em 1 de 3 (máximo de 1 crédito por dia calendário), evitando que a meta da semana seja "queimada" em um único dia.
3. **Given** um paciente joga em casa em um dia diferente dos dias agendados para lembrete (ex.: jogou na terça em vez de segunda), **When** conclui a sessão, **Then** esse dia conta normalmente como +1 no progresso da meta semanal.
4. **Given** uma sessão realizada presencialmente na clínica com o profissional, **When** essa sessão é concluída, **Then** ela não contabiliza como crédito na meta semanal de prática domiciliar do paciente.
5. **Given** um paciente no app Android, **When** ele desativa o recebimento de notificações nas preferências do app (ou revoga a permissão do Android), **Then** ele deixa de receber pushes no dispositivo, mas continua vendo a meta definida pelo profissional na tela inicial e não pode alterar os dias ou o valor da meta.

---

### User Story 4 - Acompanhamento da Meta Semanal pelo Profissional no Painel Web (Priority: P2)

Como profissional fonoaudiólogo na plataforma web, quero visualizar na lista/gestão de pacientes o progresso de cada paciente na semana atual (ex.: "2/3 esta semana", "Meta concluída" ou "Sem meta"), para identificar rapidamente quem está aderindo ao treino em casa e quem precisa de acompanhamento.

**Why this priority**: Fecha o ciclo clínico: o profissional não apenas prescreve a frequência semanal, mas acompanha a adesão real em tempo hábil antes da próxima consulta.

**Independent Test**: Pode ser testado abrindo a listagem de pacientes do profissional no painel web após alguns pacientes concluírem sessões domiciliares na semana corrente e verificando os indicadores de progresso exibidos para cada um.

**Acceptance Scenarios**:

1. **Given** um profissional acessando sua lista de pacientes, **When** a listagem é carregada, **Then** cada paciente com meta ativa exibe o resumo da meta semanal atual (ex.: dias concluídos / meta da semana, como "1/3" ou status "Concluída").
2. **Given** um paciente sem meta semanal configurada, **When** listado no painel do profissional, **Then** é exibida a indicação clara de que não há meta semanal configurada (com acesso fácil para configurar).

---

### Edge Cases

- **Paciente já jogou no dia agendado antes do horário do lembrete**: Se a meta é Seg/Qua/Sex às 18:00 e o paciente já concluiu uma sessão domiciliar na segunda às 10:00, o lembrete das 18:00 daquela segunda-feira NÃO deve ser enviado.
- **Meta de 1x por semana**: Quando a meta configurada for de apenas 1 dia na semana e 0 dias tiverem sido concluídos, o lembrete deve usar uma mensagem coerente (sem contradição entre "início" e "faltando 1", por exemplo incentivando a fazer a prática única da semana).
- **Meta de 4x a 7x por semana**: Para metas maiores que 3x (ex.: 5x na semana), quando faltarem entre 2 e N-1 dias (ex.: faltando 4, 3 ou 2), o sistema deve usar a mensagem de continuidade informando dinamicamente quantos dias faltam (ex.: "Faltam 3 dias para concluir sua meta da semana!").
- **Alteração da meta no meio da semana**: Se o paciente já concluiu 2 dias na semana e o profissional reduz a meta de 3x para 2x, o status semanal passa imediatamente a ser considerado concluído e novos lembretes de pendência são suspensos para o restante da semana (sem disparar múltiplos parabéns duplicados). Se o profissional aumenta de 2x para 4x, o progresso fica em 2/4 e os lembretes voltam a ocorrer nos próximos dias agendados.
- **Virada de semana**: Ao iniciar uma nova semana (segunda-feira 00:00 no fuso horário de referência), o contador semanal reinicia para 0 automaticamente, preservando o histórico de sessões anteriores.
- **Paciente sem dispositivo Android vinculado ou deslogado**: Se o paciente nunca abriu o app Android ou fez logout, o sistema não falha ao processar a rotina de envio — apenas ignora o disparo para aquele paciente sem impactar os demais.
- **Múltiplos dispositivos ou troca de aparelho**: Se o paciente fizer login em um novo aparelho Android ou reinstalar o aplicativo, o dispositivo ativo deve passar a receber as notificações e tokens inválidos/expirados devem ser descartados automaticamente.
- **Privacidade clínica na tela bloqueada**: O texto da notificação push exibida na tela de bloqueio do Android nunca deve expor diagnósticos, dados clínicos sensíveis ou informações médicas do paciente — apenas incentivo lúdico sobre a meta semanal de jogos.
- **Sessão abandonada ou incompleta**: Uma sessão iniciada e abandonada (não concluída) não conta como crédito para a meta semanal.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que o profissional configure, no cadastro ou edição de um paciente de sua carteira, a rotina de meta semanal composta por: seleção de 0 a 7 dias da semana e 1 horário de lembrete (hora e minuto) válido quando pelo menos 1 dia estiver selecionado.
- **FR-002**: O sistema MUST derivar automaticamente a quantidade da meta semanal a partir do número de dias selecionados pelo profissional (ex.: 3 dias selecionados = meta de 3x por semana; 0 dias selecionados = meta desativada).
- **FR-003**: O sistema MUST restringir a configuração e visualização da meta semanal de um paciente exclusivamente ao profissional responsável pela carteira daquele paciente (e a visualização somente leitura ao próprio paciente).
- **FR-004**: O sistema MUST contabilizar o progresso semanal considerando exclusivamente sessões de jogos com status concluído realizadas em contexto domiciliar pelo paciente, limitando o crédito a no máximo 1 dia concluído por data calendário (independentemente de quantas partidas o paciente jogue no mesmo dia).
- **FR-005**: O sistema MUST considerar a semana no ciclo de segunda-feira (00:00) a domingo (23:59), reiniciando a contagem de dias concluídos a cada nova semana no fuso horário configurado (padrão América/São Paulo).
- **FR-006**: O sistema MUST contar a prática domiciliar concluída em qualquer dia da semana em favor da meta semanal, mesmo que o paciente tenha jogado em um dia diferente dos dias marcados para lembrete.
- **FR-007**: O sistema MUST disparar notificações push para o aplicativo Android do paciente nos dias da semana e no horário configurados pelo profissional, somente quando todas as condições forem verdadeiras: (a) a meta semanal estiver ativa, (b) o paciente ainda não tiver atingido a meta da semana, (c) o paciente ainda não tiver concluído nenhuma sessão domiciliar naquele dia, (d) o paciente possuir notificações habilitadas e um dispositivo Android registrado e ativo.
- **FR-008**: O sistema MUST selecionar automaticamente a mensagem progressiva da notificação conforme o estado da meta semanal no momento do disparo:
  - **Meta de 1x (0/1)**: mensagem de incentivo para completar a prática da semana;
  - **Início da meta (0 concluídos de N, com N >= 2)**: mensagem motivacional de início (ex.: "Vamos começar a meta da semana! Faltam N dias.");
  - **Progresso intermediário (faltando entre 2 e N-1 dias)**: mensagem de continuidade com a contagem restante (ex.: "Vamos continuar a meta da sua semana! Faltam X dias.");
  - **Reta final (faltando exatamente 1 dia, com N >= 2)**: mensagem de quase conclusão (ex.: "Estamos quase terminando a meta! Falta só 1 dia nesta semana.").
- **FR-009**: O sistema MUST enviar uma notificação push de celebração (parabéns) uma única vez por semana no momento em que o paciente concluir o dia que atinge 100% da meta semanal, desde que possua notificações habilitadas no Android.
- **FR-010**: O sistema MUST garantir idempotência nos envios de notificação, impedindo que um paciente receba o mesmo lembrete duplicado no mesmo dia ou mais de uma notificação de parabéns na mesma semana.
- **FR-011**: O aplicativo Android MUST solicitar a permissão de notificações ao paciente de forma clara, registrar o dispositivo autenticado para recebimento de pushes e remover/desativar o vínculo do dispositivo ao realizar logout.
- **FR-012**: O aplicativo Android MUST direcionar o paciente diretamente para a tela de jogos disponíveis ao tocar em uma notificação push de meta semanal.
- **FR-013**: O aplicativo Android MUST exibir para o paciente o resumo visual da sua meta semanal atual (dias concluídos, meta da semana e dias/horário configurados ou estado de meta concluída) quando houver meta ativa.
- **FR-014**: O aplicativo Android MUST oferecer um controle simples para o paciente/responsável ativar ou desativar o recebimento de lembretes push no app, sem permitir que o paciente edite os dias, horário ou quantidade da meta definida pelo profissional.
- **FR-015**: A plataforma web MUST exibir ao profissional o progresso da meta semanal atual de cada paciente em sua área de gestão de pacientes.
- **FR-016**: Todas as notificações push MUST omitir dados clínicos sensíveis, diagnósticos ou informações médicas identificáveis no título e no corpo da mensagem.

### Key Entities

- **Configuração de Meta Semanal do Paciente**: Define a rotina terapêutica domiciliar atribuída pelo profissional a um paciente específico — contém os dias da semana selecionados (derivando a meta de 1 a 7x/semana), o horário de lembrete, o fuso horário de referência, o estado de ativação e a preferência de recebimento do paciente.
- **Dispositivo de Notificação do Paciente**: Representa o aparelho Android autenticado capaz de receber notificações push para um usuário específico — registra o identificador de entrega do aparelho, plataforma, estado ativo/inativo e última atualização, sendo desvinculado ao encerrar sessão ou quando o destino se tornar inválido.
- **Progresso Semanal do Paciente**: Visão consolidada (calculada ou registrada por semana) do total de dias distintos com ao menos uma sessão domiciliar concluída frente à meta semanal vigente, indicando quantos dias faltam e se a meta já foi alcançada.
- **Registro de Envio de Notificação**: Histórico dos disparos realizados (lembrete diário ou celebração semanal) associado ao paciente, data/semana de referência e tipo de mensagem, usado para garantir idempotência (evitar duplicidades) e rastreabilidade operacional sem expor dados sensíveis.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Profissionais conseguem configurar ou atualizar os dias e o horário da meta semanal de um paciente em menos de 30 segundos dentro do fluxo de gestão de pacientes.
- **SC-002**: 100% dos lembretes agendados respeitam a regra de negócio de não envio quando o paciente já concluiu a meta semanal, já jogou no dia corrente ou desativou notificações (zero lembretes indevidos ou duplicados).
- **SC-003**: As notificações push chegam ao dispositivo Android ativo em até 5 minutos após o horário configurado pelo profissional (em condições normais de conectividade).
- **SC-004**: 100% das sessões domiciliares concluídas atualizam o indicador de progresso semanal no app Android e no painel do profissional em conformidade com o limite de no máximo 1 crédito por dia calendário.
- **SC-005**: Ao tocar em uma notificação push no Android, o paciente é levado diretamente à lista de jogos disponíveis em 100% dos casos em que possui sessão ativa no aplicativo.

## Assumptions

- **Escopo de perfis (v1)**: Esta funcionalidade cobre exclusivamente o modelo clínico (`PROFISSIONAL` configurando/acompanhando e `PACIENTE` recebendo pushes e visualizando o progresso). Metas e lembretes para o perfil `AUTONOMO` ficam fora do escopo desta versão.
- **Plataforma de recebimento (v1)**: O recebimento de notificações push nesta etapa tem foco exclusivo no aplicativo **Android** (notificações web push e iOS ficam fora do escopo imediato, embora a modelagem de dispositivo suporte expansão futura).
- **Fuso horário padrão**: Enquanto não houver seletor explícito de fuso horário por paciente, o sistema adota `America/Sao_Paulo` como fuso horário padrão para definição de "dia calendário", "início da semana (segunda-feira 00:00)" e disparo no horário configurado.
- **Textos das mensagens**: As mensagens progressivas e a mensagem de parabéns são textos padrão cuidadosamente redigidos e gerenciados pelo sistema (em português do Brasil, tom acolhedor e lúdico), sem necessidade de edição manual de texto pelo profissional nesta versão.
- **Contabilização retroativa na mesma semana**: Se o profissional configurar uma meta semanal no meio da semana (ex.: quarta-feira), sessões domiciliares já concluídas pelo paciente desde a segunda-feira daquela mesma semana contam normalmente para o progresso semanal atual.
- **Conectividade e permissão do sistema operacional**: A entrega efetiva de notificações push no Android depende de conectividade à internet do aparelho e da concessão de permissão de notificações pelo usuário no sistema operacional Android.
