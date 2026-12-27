# Feature Specification: Acesso de Profissionais no Aplicativo Mobile

**Feature Branch**: `010-mobile-professional-access`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Preciso permitir o acesso de profissionais no app também além do web." (Complementa a feature `009-mcp-ai-connector` permitindo ao profissional gerir sua carteira, confirmar convites da IA, executar sessões clínicas presenciais e gerir conexões de IA direto pelo aplicativo Flutter.)

## Decisões de Alinhamento (Grill-Me 2026-12-25)

| # | Tema | Decisão |
|---|------|---------|
| D1 | Escopo v1 | Fluxo clínico completo no mobile: login com MFA, carteira de pacientes (cadastrar/editar/prescrever jogos/meta semanal), confirmar e reenviar convites da IA, alternar contexto clínico para jogar no prontuário do paciente e gerenciar Conexões de IA |
| D2 | MFA e Biometria | Fluxo MFA TOTP completo no app (setup com chave/QR + verificação de 6 dígitos) + login biométrico opcional após o 1º login com MFA verificado no dispositivo |
| D3 | Navegação e Contexto | 4 abas na Bottom Navigation (`Pacientes`, `Jogos`, `Progresso`, `Perfil`) + banner fixo no topo indicando o contexto ativo ("Modo Teste" vs. "Atendendo: Paciente"), bloqueado durante partidas em andamento |
| D4 | Proteção na entrega do aparelho | Confirmação padrão ao sair da partida + opção "Travar tela na sessão do paciente" (exige biometria/PIN do aparelho para voltar à carteira de pacientes); `ADMIN` permanece bloqueado no app (somente portal web) |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Login do Profissional com MFA TOTP e Biometria no Mobile (Priority: P1)

Como fonoaudiólogo (`PROFISSIONAL`), quero fazer login no aplicativo mobile usando minha conta FonoGames, configurar ou validar minha verificação em duas etapas (MFA TOTP de 6 dígitos) direto no celular e, opcionalmente, ativar o login biométrico para reentradas rápidas no mesmo aparelho, para acessar minhas ferramentas clínicas sem depender de um computador.

**Why this priority**: Hoje o aplicativo bloqueia o perfil `PROFISSIONAL` e contas com MFA ativo (`RoleBlockedPage`). Sem desbloquear o login seguro com MFA obrigatório, nenhuma funcionalidade profissional existe no mobile.

**Independent Test**: Fazer login no app com uma conta `PROFISSIONAL` sem MFA (concluir setup exibindo QR/chave copiável + código de 6 dígitos) e com outra já com MFA (validar 6 dígitos); ativar biometria, bloquear/reabrir o app e confirmar reentrada segura; tentar entrar como `ADMIN` e confirmar que continua bloqueado.

**Acceptance Scenarios**:

1. **Given** um `PROFISSIONAL` sem MFA configurado entrando no app pela primeira vez, **When** autentica com e-mail/senha ou Google, **Then** o app conduz para a tela de configuração de MFA exibindo chave secreta copiável, link/QR para app autenticador e campo para confirmar o código de 6 dígitos.
2. **Given** um `PROFISSIONAL` com MFA já configurado, **When** faz login no app, **Then** o app solicita o código TOTP de 6 dígitos e, após validação, libera o painel profissional.
3. **Given** um `PROFISSIONAL` que concluiu o login com MFA válido no aparelho, **When** aceita ativar a biometria do dispositivo, **Then** futuras reentradas no mesmo aparelho podem usar biometria sem redigitar senha nem TOTP, respeitando o timeout de inatividade de 30 minutos e a revogação de sessão.
4. **Given** um `PACIENTE` ou `AUTONOMO` que habilitou MFA opcional pela web, **When** faz login no app, **Then** consegue validar o código TOTP normalmente (deixa de cair em tela de bloqueio).
5. **Given** um usuário `ADMIN`, **When** tenta fazer login no app, **Then** continua vendo a tela de bloqueio orientando o uso do portal web.

---

### User Story 2 - Navegação Profissional, Alternância de Contexto Clínico e Atendimento Presencial (Priority: P1)

Como fonoaudiólogo usando o app em consultório, quero navegar entre `Pacientes`, `Jogos`, `Progresso` e `Perfil`, alternar facilmente entre meu "Modo Teste Livre" e o contexto de um paciente específico pelo banner fixo no topo, e executar jogos gravando as métricas diretamente no prontuário daquele paciente — com opção de travar a tela quando eu entregar o celular/tablet à criança.

**Why this priority**: É o principal diferencial do app mobile para o profissional: conduzir sessões presenciais táteis no tablet/celular com registro automático no prontuário e proteção dos dados de outros pacientes.

**Independent Test**: Entrar como `PROFISSIONAL`, jogar no Modo Teste (verificar que não entra no prontuário de pacientes), selecionar um paciente no banner/lista, ativar a trava de sessão, iniciar uma partida, verificar gravação no prontuário do paciente e confirmar que voltar à carteira exige biometria/PIN do aparelho.

**Acceptance Scenarios**:

1. **Given** um `PROFISSIONAL` autenticado no app, **When** entra na tela principal, **Then** visualiza 4 abas (`Pacientes`, `Jogos`, `Progresso`, `Perfil`) e um banner fixo no topo indicando "Modo Teste Livre" por padrão.
2. **Given** o profissional no "Modo Teste Livre", **When** joga qualquer jogo do catálogo completo, **Then** a sessão é registrada como teste profissional, sem afetar o histórico de nenhum paciente.
3. **Given** o profissional selecionando um paciente da sua carteira, **When** o contexto muda para "Atendendo: [Nome]", **Then** o banner destaca o paciente ativo, a aba `Jogos` exibe os jogos do paciente e toda partida executada grava métricas diretamente no prontuário desse paciente.
4. **Given** uma partida em andamento no contexto de um paciente, **When** tenta trocar de paciente pelo banner, **Then** a troca fica bloqueada até o encerramento ou saída confirmada da partida.
5. **Given** o profissional que ativou "Travar tela na sessão do paciente" antes de entregar o aparelho à criança, **When** alguém tenta sair do contexto do paciente ou acessar a aba `Pacientes`/`Perfil`, **Then** o app exige desbloqueio via biometria ou PIN do aparelho.

---

### User Story 3 - Gestão da Carteira de Pacientes e Convites no Mobile (Priority: P2)

Como fonoaudiólogo, quero listar e buscar meus pacientes no app, cadastrar novos pacientes (por convite de e-mail padrão ou senha temporária), editar dados/jogos prescritos/meta semanal, e confirmar ou reenviar convites de ativação (incluindo pacientes criados pela minha IA via MCP), para resolver tarefas clínicas do dia a dia direto do celular.

**Why this priority**: Fecha a ponta mobile da feature `009-mcp-ai-connector` (confirmação humana rápida pelo celular de pacientes criados via IA) e oferece paridade de gestão de carteira com o portal web.

**Independent Test**: Buscar um paciente no app, cadastrar um novo paciente por convite, editar jogos e meta semanal de um paciente existente, e confirmar o convite de um paciente criado pela IA em status "Aguardando confirmação" (corrigindo o e-mail se necessário) e reenviar um convite pendente.

**Acceptance Scenarios**:

1. **Given** o profissional na aba `Pacientes`, **When** busca por nome ou filtra por pendência de ativação, **Then** visualiza apenas os pacientes ativos da sua carteira com status de ativação, plano e meta semanal.
2. **Given** um paciente criado pela IA em "Aguardando confirmação", **When** o profissional toca no destaque, confere (ou corrige) o e-mail do responsável e confirma, **Then** o convite por e-mail é disparado e o status muda para "Convite enviado".
3. **Given** um paciente com convite pendente, expirado ou com falha no envio, **When** o profissional toca em "Reenviar convite", **Then** um novo convite é enviado e os links anteriores são invalidados.
4. **Given** o profissional tocando em "Novo paciente", **When** preenche os dados, escolhe jogos e meta semanal e salva (com convite padrão ou alternativa de senha temporária), **Then** o paciente é criado com as mesmas validações do web e aparece imediatamente na carteira.
5. **Given** o profissional editando um paciente da carteira, **When** altera dados cadastrais, jogos liberados ou meta semanal, **Then** as alterações persistem imediatamente e ficam sincronizadas com o web e com o app do paciente.

---

### User Story 4 - Acompanhamento de Progresso Clínico e Conexões de IA no Mobile (Priority: P2)

Como fonoaudiólogo, quero consultar o progresso e histórico de sessões dos meus pacientes na aba `Progresso` e gerenciar minhas `Conexões de IA` (ver IAs conectadas, histórico de 90 dias e revogar acesso) na aba `Perfil`, para acompanhar evolução e segurança clínica pelo celular.

**Why this priority**: Garante visibilidade rápida da evolução do paciente durante o atendimento e completa a gestão de segurança das conexões MCP (FR-020 da 009) também para profissionais no mobile.

**Independent Test**: Selecionar um paciente e abrir a aba `Progresso` comparando sessões/acertos/meta semanal com o web; abrir `Perfil` → `Conexões de IA`, visualizar uma IA conectada, inspecionar seu histórico e revogá-la.

**Acceptance Scenarios**:

1. **Given** o profissional com um paciente selecionado no contexto, **When** abre a aba `Progresso`, **Then** visualiza métricas de acertos, sessões recentes e adesão à meta semanal daquele paciente.
2. **Given** o profissional no "Modo Teste Livre", **When** abre a aba `Progresso`, **Then** vê seu resumo de testes livres e um atalho claro para selecionar um paciente e ver o progresso clínico dele.
3. **Given** o profissional na aba `Perfil`, **When** toca em "Conexões de IA", **Then** visualiza todas as IAs conectadas à sua conta, dias restantes até expiração, histórico de 90 dias e botão para revogar imediatamente.

---

### Edge Cases

- Profissional tenta ativar "Travar tela na sessão do paciente" em aparelho sem biometria nem PIN configurado: o app informa que é necessário configurar um bloqueio de tela no sistema operacional ou oferece confirmação simples por senha da conta.
- Sessão expira após 30 minutos de inatividade enquanto o profissional está com a trava de sessão ativa: ao desbloquear ou encerrar a partida, o app redireciona para reautenticação preservando o encerramento seguro da sessão de jogo.
- Profissional perde conexão com a internet durante o atendimento: exibe estado de erro amigável com opção de tentar novamente sem perder o paciente selecionado no banner.
- Código TOTP digitado incorreto ou expirado (janela de 30 s): exibe mensagem clara permitindo nova tentativa e respeitando limite de tentativas do backend.
- Profissional tem MFA resetado por um `ADMIN` enquanto usa o app: a sessão é invalidada na próxima chamada e o app conduz novamente para o setup de MFA.
- Tentativa de acessar ou editar paciente de outra carteira: bloqueada pelo backend (isolamento por `professionalId`), com mensagem de erro sem vazar dados.

## Requirements *(mandatory)*

### Functional Requirements

#### Autenticação, MFA e Biometria

- **FR-001**: O aplicativo mobile MUST permitir o login e a navegação de contas com perfil `PROFISSIONAL`, mantendo o bloqueio orientativo exclusivo para contas `ADMIN`.
- **FR-002**: O aplicativo MUST implementar o fluxo completo de configuração de MFA TOTP (exibição de QR Code, chave manual copiável e confirmação de código de 6 dígitos) para contas que exijam setup (`MFA_SETUP`).
- **FR-003**: O aplicativo MUST implementar a tela de verificação MFA TOTP de 6 dígitos (`MFA_VERIFY`) para `PROFISSIONAL` e para contas `PACIENTE`/`AUTONOMO` que tenham MFA opcional habilitado.
- **FR-004**: O aplicativo MUST permitir que o `PROFISSIONAL` habilite login biométrico no dispositivo **somente após** concluir um login com MFA verificado naquele aparelho, respeitando o timeout de inatividade de 30 minutos e a revogação de credenciais.

#### Navegação e Contexto Clínico

- **FR-005**: Para `PROFISSIONAL`, a navegação principal MUST exibir 4 abas: `Pacientes`, `Jogos`, `Progresso` e `Perfil`.
- **FR-006**: O shell profissional MUST exibir um banner fixo no topo indicando o contexto clínico ativo ("Modo Teste Livre" ou "Atendendo: [Nome do Paciente]") com ação rápida para alternar ou encerrar o contexto do paciente.
- **FR-007**: A troca de contexto clínico MUST ficar bloqueada enquanto houver uma partida em andamento.
- **FR-008**: Partidas executadas no "Modo Teste Livre" MUST ser gravadas com origem de teste profissional sem vínculo a prontuário; partidas no contexto de um paciente MUST ser gravadas no prontuário do paciente selecionado com origem clínica presencial.
- **FR-009**: O profissional MUST poder ativar a opção "Travar tela na sessão do paciente"; enquanto ativa, sair do contexto do paciente ou acessar `Pacientes`/`Perfil` MUST exigir autenticação local do dispositivo (biometria/PIN) ou senha da conta.

#### Carteira de Pacientes, Convites e Conexões de IA

- **FR-010**: Na aba `Pacientes`, o profissional MUST poder listar, buscar por nome e filtrar pacientes por pendência de ativação, visualizando status de ativação, plano e meta semanal.
- **FR-011**: O profissional MUST poder cadastrar novos pacientes pelo app (com convite por e-mail como padrão e senha temporária como alternativa explícita) e editar dados cadastrais, jogos liberados e meta semanal de pacientes da sua carteira.
- **FR-012**: O profissional MUST poder conferir/corrigir o e-mail e confirmar o envio de convite para pacientes em "Aguardando confirmação" (criados pela IA), bem como reenviar convites pendentes/expirados/com falha.
- **FR-013**: Na aba `Progresso`, o profissional MUST visualizar histórico de sessões, taxa de acerto e adesão à meta semanal do paciente ativo no contexto (ou atalho de seleção quando estiver em Modo Teste).
- **FR-014**: Na aba `Perfil`, o profissional (assim como `PACIENTE` e `AUTONOMO`) MUST ter acesso à tela "Conexões de IA" com listagem, histórico de auditoria dos últimos 90 dias e revogação imediata.
- **FR-015**: Toda comunicação do app mobile com a API MUST consumir exclusivamente contratos gerados a partir do OpenAPI oficial (`apps/api/openapi.json`), sem DTOs manuais, e cumprir acessibilidade nativa (`Semantics` e alvos >= `48x48dp`).

### Key Entities *(include if feature involves data)*

- **Contexto Clínico Mobile (Clinical Context)**: estado local da sessão do profissional no aparelho (`TESTE_LIVRE` ou `PACIENTE` selecionado + flag opcional de trava de sessão ativa).
- **Entidades existentes reutilizadas via API/OpenAPI**: Usuário (`PROFISSIONAL`), Sessão MFA, Credencial Biométrica, Paciente (com `activationStatus` e `latestInvite`), Plano Terapêutico, Meta Semanal, Sessão de Jogo e Conexão de IA (com logs de auditoria).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um profissional consegue entrar no app mobile (incluindo verificação MFA) e iniciar uma partida no contexto de um paciente em menos de 90 segundos.
- **SC-002**: 100% das contas `ADMIN` continuam bloqueadas no app mobile; 100% das contas `PROFISSIONAL` sem MFA verificado são impedidas de acessar dados clínicos.
- **SC-003**: 100% das partidas jogadas no Modo Teste Livre não geram registros em prontuários de pacientes, e 100% das partidas em contexto de paciente gravam no prontuário correto.
- **SC-004**: Com a trava de sessão ativada, 100% das tentativas de retornar à aba `Pacientes` ou `Perfil` exigem biometria/PIN do dispositivo.
- **SC-005**: Um profissional consegue confirmar e enviar o convite de um paciente criado pela IA pelo celular em menos de 30 segundos.
- **SC-006**: 0 DTOs manuais adicionados em `apps/mobile` e 100% de aprovação em `flutter analyze` e `flutter test`.

## Assumptions

- Todos os endpoints necessários no backend (`POST /auth/mfa/setup`, `POST /auth/mfa/verify`, `/patients`, `/patients/:id/invite/confirm`, `/patients/:id/invite/resend`, `/games/sessions`, `/ai-connections`) já existem na API após a feature `009-mcp-ai-connector`.
- O fluxo de cadastro e edição de jogos do catálogo global (`ADMIN`) permanece exclusivo do portal web.
- A trava de tela na sessão do paciente é uma proteção de aplicativo (exige biometria/PIN para sair da área de jogo/paciente); bloqueio em nível de sistema operacional (Kiosk/Guided Access nativo) é responsabilidade opcional do usuário nas configurações do Android/iOS.
- O app mobile continua 100% livre de anúncios e segue integralmente o Design System oficial da FonoGames.
