# Feature Specification: Autenticação, Sessão Segura e Shell Inicial do Aplicativo Mobile

**Feature Branch**: `004-mobile-patient-auth`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "004-mobile-patient-auth (antes de codar a tela de login): fluxo de login Firebase no Flutter, POST /auth/sync, GET /auth/me, bloqueio/tratamento de mustChangePassword e roles (PACIENTE/AUTONOMO), armazenamento seguro do token e shell inicial."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Login de Paciente ou Usuário Autônomo no Aplicativo Mobile (Priority: P1)

Como usuário com perfil `PACIENTE` ou `AUTONOMO` da plataforma FonoGames, quero fazer login no aplicativo mobile com meu e-mail e senha para entrar de forma rápida e segura no meu espaço inicial de práticas terapêuticas.

**Why this priority**: É a porta de entrada obrigatória do aplicativo mobile. Sem autenticação confiável, sincronização do perfil interno e armazenamento seguro da sessão no aparelho, nenhum paciente consegue acessar seus jogos ou registrar progresso.

**Independent Test**: Pode ser testado de forma independente inserindo credenciais válidas de um `PACIENTE` (já com senha pessoal definida) ou de um `AUTONOMO` na tela de login mobile e confirmando que a identidade é verificada, o perfil é carregado da fonte de verdade interna, a sessão fica salva de forma protegida no aparelho e o usuário é levado ao shell inicial do aplicativo.

**Acceptance Scenarios**:

1. **Given** um usuário ativo com perfil `PACIENTE` ou `AUTONOMO`, e-mail verificado e sem pendências de primeiro acesso, **When** ele informa e-mail e senha válidos na tela de login e toca em entrar, **Then** sua identidade é validada, seu cadastro é sincronizado com a fonte de verdade interna, a credencial de sessão é armazenada em cofre seguro do dispositivo e ele é direcionado ao shell inicial do aplicativo.
2. **Given** um usuário já autenticado anteriormente no aparelho com sessão ainda válida, **When** ele reabre o aplicativo, **Then** o sistema valida silenciosamente a sessão ativa com a fonte de verdade interna e direciona o usuário diretamente ao shell inicial sem exigir novo login.
3. **Given** um usuário que informa e-mail ou senha incorretos, **When** ele tenta entrar, **Then** o aplicativo impede o acesso e exibe uma mensagem clara e acolhedora em português do Brasil sem revelar qual campo específico falhou nem confirmar a existência da conta.
4. **Given** um usuário tentando entrar com e-mail em formato inválido ou campos vazios, **When** ele toca em entrar, **Then** o aplicativo bloqueia o envio antes da requisição e orienta de forma acessível qual campo precisa ser corrigido.

---

### User Story 2 - Troca Obrigatória de Senha no Primeiro Acesso de Paciente (Priority: P1)

Como `PACIENTE` que recebeu credenciais temporárias geradas pelo meu fonoaudiólogo, quero ser guiado a criar uma nova senha pessoal no primeiro acesso ao aplicativo mobile antes de entrar na área de jogos, garantindo a privacidade da minha conta.

**Why this priority**: Pacientes recebem senhas iniciais criadas pelo profissional; bloquear o acesso ao conteúdo até a troca obrigatória protege dados de saúde e cumpre a política de segurança da plataforma.

**Independent Test**: Pode ser testado autenticando no aplicativo com uma conta `PACIENTE` marcada com exigência de troca de senha e verificando que o shell inicial permanece bloqueado até a definição e confirmação de uma nova senha dentro da política de segurança.

**Acceptance Scenarios**:

1. **Given** um usuário `PACIENTE` cuja conta exige troca obrigatória de senha no primeiro acesso, **When** ele faz login com a senha temporária válida, **Then** o aplicativo bloqueia o acesso ao shell inicial e apresenta exclusivamente o fluxo de definição de nova senha pessoal.
2. **Given** o `PACIENTE` na tela de troca obrigatória de senha, **When** ele informa uma nova senha válida (mínimo de 8 caracteres, com pelo menos uma letra maiúscula e uma letra minúscula, diferente da senha temporária) e confirma, **Then** a senha é atualizada, a pendência é encerrada na fonte de verdade interna e o usuário é liberado para o shell inicial.
3. **Given** o `PACIENTE` na tela de troca obrigatória de senha, **When** ele fecha ou reinicia o aplicativo sem concluir a troca, **Then** ao reabrir o aplicativo o acesso ao shell inicial continua bloqueado, exigindo novamente a conclusão da troca de senha ou novo login.

---

### User Story 3 - Restrição de Perfis Permitidos no Aplicativo Mobile (Priority: P1)

Como plataforma clínica com papéis bem definidos, quero garantir que apenas usuários dos perfis `PACIENTE` e `AUTONOMO` utilizem o aplicativo mobile de práticas, orientando usuários de perfis administrativos ou clínicos (`ADMIN` e `PROFISSIONAL`) a utilizarem o portal web.

**Why this priority**: O aplicativo mobile é dedicado exclusivamente à jornada lúdica e doméstica de pacientes e usuários autônomos; bloquear perfis administrativos/clínicos evita exposição indevida de sessões privilegiadas e mantém a separação de responsabilidades.

**Independent Test**: Pode ser testado autenticando no aplicativo mobile com uma conta `ADMIN` ou `PROFISSIONAL` e verificando que a sessão local é encerrada/impedida de avançar ao shell inicial, exibindo uma mensagem clara direcionando o usuário ao acesso web.

**Acceptance Scenarios**:

1. **Given** um usuário com perfil `PROFISSIONAL` ou `ADMIN` na fonte de verdade interna, **When** ele tenta fazer login no aplicativo mobile, **Then** o aplicativo impede a entrada no shell inicial, limpa qualquer credencial local armazenada e exibe mensagem orientativa informando que perfis profissionais e administrativos devem acessar a plataforma pelo navegador web.
2. **Given** um usuário cujo perfil ou status foi alterado para inativo ou não permitido enquanto estava com sessão salva no celular, **When** ele reabre o aplicativo ou executa uma ação autenticada, **Then** o aplicativo revoga a sessão local imediatamente, limpa o armazenamento seguro e retorna à tela de login com aviso claro.

---

### User Story 4 - Shell Inicial do Usuário, Recuperação de Senha e Logout Seguro (Priority: P2)

Como `PACIENTE` ou `AUTONOMO` autenticado no aplicativo mobile, quero visualizar um shell inicial claro com minha saudação, abas principais (Início/Jogos, Progresso e Perfil), além de poder recuperar minha senha quando esquecer e sair da conta com segurança em aparelhos compartilhados.

**Why this priority**: Entrega a estrutura navegável pronta para receber o catálogo de jogos, metas e notificações nas próximas entregas, enquanto garante recuperação de acesso e encerramento seguro da sessão no celular (comum em aparelhos compartilhados entre pais e filhos).

**Independent Test**: Pode ser testado entrando com uma conta válida, navegando entre as abas do shell inicial, verificando o estado vazio acolhedor nas áreas ainda sem jogos sincronizados, acionando o logout e confirmando que o retorno ao aplicativo exige novo login.

**Acceptance Scenarios**:

1. **Given** um `PACIENTE` ou `AUTONOMO` autenticado e sem pendências, **When** ele entra no aplicativo, **Then** visualiza o shell inicial com saudação personalizada pelo nome, indicação clara do seu modo de uso e navegação entre as áreas principais (**Jogos**, **Progresso** e **Perfil**), sem qualquer anúncio ou conteúdo promocional invasivo.
2. **Given** um usuário na tela de login que esqueceu sua senha, **When** ele solicita a recuperação informando seu e-mail, **Then** o aplicativo dispara o fluxo de redefinição e exibe confirmação neutra sem revelar se o e-mail existe na base.
3. **Given** um usuário autenticado no shell inicial, **When** ele aciona a opção **Sair** na aba de Perfil, **Then** todos os dados e credenciais de sessão são removidos do armazenamento seguro do aparelho e o aplicativo retorna imediatamente à tela de login.
4. **Given** um usuário autenticado que permanece inativo por 30 minutos consecutivos, **When** o tempo limite é atingido e ele retorna ao aplicativo, **Then** a sessão local é encerrada automaticamente e novo login é solicitado para proteger a conta.

---

### Edge Cases

- **E-mail ainda não verificado**: Se um usuário `AUTONOMO` tentar entrar no aplicativo sem ter confirmado seu e-mail, o sistema bloqueia a entrada no shell inicial, informa que a verificação é obrigatória e oferece opção para reenviar o e-mail de confirmação.
- **Conta desativada ou sessão revogada**: Se a conta for inativada ou a sessão revogada externamente, o aplicativo invalida a credencial local na próxima verificação e retorna à tela de login com mensagem explicativa.
- **Falha de rede durante login ou reabertura do app**: Em caso de falta de internet ou instabilidade na verificação de sessão, o aplicativo exibe estado de erro acolhedor com ação explícita de **Tentar novamente** (e opção de sair/trocar de conta), nunca ficando travado em carregamento infinito.
- **Sincronização inicial interrompida**: Se a autenticação de identidade concluir, mas a sincronização com o cadastro interno falhar por queda de rede, uma nova tentativa retoma a sincronização de forma idempotente sem duplicar conta nem bloquear o usuário.
- **Troca de senha rejeitada por política fraca ou repetição**: Se o paciente tentar reutilizar a senha temporária ou informar senha fora dos critérios mínimos, o formulário indica exatamente qual regra não foi atendida antes ou durante a validação.
- **Excesso de tentativas inválidas**: Após múltiplas tentativas consecutivas inválidas de login ou recuperação de senha, o aplicativo informa que houve excesso de tentativas e orienta aguardar antes de tentar novamente.
- **Dispositivo sem biometria/bloqueio configurado**: Mesmo em aparelhos Android/iOS sem biometria configurada, as credenciais de sessão permanecem protegidas em armazenamento seguro criptografado do sistema operacional (nunca em preferências de texto puro).
- **Preferência de redução de movimento e leitores de tela**: Toda a tela de login, troca de senha e shell inicial deve manter alvos de toque confortáveis, rótulos semânticos claros e respeitar a preferência do sistema para reduzir animações.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O aplicativo mobile MUST permitir autenticação por e-mail e senha através do provedor de identidade oficial da plataforma, validando formato de e-mail e preenchimento obrigatório antes do envio.
- **FR-002**: Após validar a identidade do usuário, o aplicativo MUST sincronizar a conta de forma idempotente com a fonte de verdade interna da plataforma e obter o perfil de acesso, status da conta e próximo passo obrigatório exclusivamente dessa fonte de verdade.
- **FR-003**: O aplicativo mobile MUST restringir o acesso ao shell principal exclusivamente aos perfis `PACIENTE` e `AUTONOMO`; tentativas de login pelos perfis `ADMIN` ou `PROFISSIONAL` MUST ser bloqueadas com limpeza imediata das credenciais locais e orientação clara para uso do portal web.
- **FR-004**: O aplicativo MUST detectar contas marcadas com exigência de troca obrigatória de senha no primeiro acesso (tipicamente `PACIENTE`) e bloquear o acesso ao shell inicial até que o usuário defina uma nova senha válida (mínimo de 8 caracteres, ao menos uma letra maiúscula e uma minúscula, diferente da senha temporária) e confirme a atualização junto à fonte de verdade interna.
- **FR-005**: O aplicativo MUST bloquear o acesso ao shell inicial para contas com e-mail não verificado quando exigido pela fonte de verdade interna, informando claramente a pendência e permitindo reenvio da confirmação.
- **FR-006**: O aplicativo MUST persistir credenciais/tokens de sessão exclusivamente em armazenamento seguro criptografado do dispositivo, sendo estritamente proibido gravar tokens, senhas ou dados clínicos sensíveis em armazenamento simples ou logs.
- **FR-007**: Ao reabrir o aplicativo com credencial armazenada, o sistema MUST revalidar a sessão junto à fonte de verdade interna antes de liberar o shell inicial, respeitando revogação, inativação de conta, alteração de perfil e pendência de troca de senha.
- **FR-008**: O aplicativo MUST aplicar encerramento automático da sessão após 30 minutos consecutivos de inatividade e oferecer opção explícita de encerramento manual (**Sair**) que limpa integralmente o armazenamento seguro local e retorna à tela de login.
- **FR-009**: O aplicativo MUST disponibilizar fluxo de recuperação de senha via e-mail a partir da tela de login, exibindo confirmação neutra que não revele se o endereço informado está cadastrado.
- **FR-010**: O aplicativo MUST exibir um shell inicial autenticado com saudação personalizada pelo nome do usuário, navegação por abas (**Jogos**, **Progresso** e **Perfil**), tratamento explícito dos estados de carregamento, vazio e erro (com opção de tentar novamente) e ausência total de propagandas ou menções a anúncios.
- **FR-011**: O aplicativo MUST seguir integralmente os padrões visuais e de acessibilidade da plataforma: paleta semântica oficial sem cores improvisadas, alvos de toque mínimos confortáveis (`>= 48x48dp`), rótulos acessíveis para leitores de tela, desabilitação de envios duplicados durante carregamento e respeito à preferência de redução de movimento do dispositivo.
- **FR-012**: Todo contrato de dados trocado entre o aplicativo mobile e o backend MUST derivar exclusivamente do contrato oficial publicado pela plataforma, sem definição manual duplicada de estruturas de dados de API.

### Key Entities *(include if feature involves data)*

- **Sessão Mobile do Usuário**: Representa o estado autenticado ativo no dispositivo, composto pela credencial de acesso armazenada de forma protegida, timestamp de última atividade (para controle do timeout de 30 minutos) e estado de prontidão da sessão.
- **Perfil Autenticado**: Representa os dados retornados pela fonte de verdade interna para o usuário conectado: identificador interno, nome, e-mail, indicação de e-mail verificado, perfil de acesso (`PACIENTE`, `AUTONOMO`, `PROFISSIONAL` ou `ADMIN`), status da conta (`ACTIVE` ou inativo), indicador de troca obrigatória de senha e próximo passo de navegação exigido pela plataforma.
- **Pendência de Acesso**: Representa bloqueios que impedem a entrada direta no shell inicial (troca obrigatória de senha, verificação de e-mail pendente, perfil não permitido no mobile ou conta inativa).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Usuários `PACIENTE` ou `AUTONOMO` com credenciais válidas e sem pendências concluem o login e chegam ao shell inicial em menos de 5 segundos em condições normais de conexão móvel.
- **SC-002**: 100% das tentativas de login com perfis `ADMIN` ou `PROFISSIONAL`, contas inativas ou pacientes com troca de senha pendente são impedidas de visualizar o shell inicial antes de cumprir os requisitos de acesso.
- **SC-003**: 100% das reaberturas do aplicativo com sessão válida restauram o acesso do usuário automaticamente sem pedir senha novamente, e 100% dos encerramentos manuais ou por inatividade de 30 minutos removem as credenciais locais e exigem nova autenticação.
- **SC-004**: Usuários `PACIENTE` em primeiro acesso conseguem concluir a troca obrigatória de senha e chegar ao shell inicial em menos de 2 minutos sem necessidade de suporte externo.
- **SC-005**: 100% das telas do fluxo (login, recuperação de senha, troca obrigatória de senha e shell inicial) exibem feedback claro em estados de carregamento, erro de rede e campos inválidos, mantendo conformidade de acessibilidade e zero travamentos.

## Assumptions

- **Cadastro de novos usuários no mobile**: Para esta primeira entrega (`004-mobile-patient-auth`), o foco é o login de contas já existentes (`PACIENTE` criado pelo fonoaudiólogo e `AUTONOMO` já cadastrado) e recuperação de senha; o auto-cadastro autônomo dentro do app mobile pode ser adicionado em uma entrega posterior sem impactar esta base.
- **MFA no mobile**: Conforme a Constituição da FonoGames, MFA TOTP é obrigatório apenas para `ADMIN` e `PROFISSIONAL` (que não acessam o app mobile) e opcional para `PACIENTE` e `AUTONOMO`; caso um `PACIENTE` ou `AUTONOMO` tenha ativado MFA opcionalmente pela web, o fluxo mobile deverá informar a necessidade de verificação ou suportar o código TOTP conforme definido na etapa de planejamento técnico.
- **Conteúdo inicial das abas do shell**: Nesta entrega, as abas **Jogos** e **Progresso** exibem o shell estruturado e estados vazios/carregamento prontos para receber o catálogo real de jogos (port do `sound-image`) e o módulo de metas/notificações (`005-mobile-goals-notifications`) nas próximas specs.
- **Reaproveitamento da infraestrutura de autenticação existente**: O provedor de identidade e as regras de validação/sincronização já estabelecidas na spec `002-firebase-auth-login` são integralmente reutilizados, sem alterações destrutivas no backend ou banco de dados.
