# Feature Specification: Login com Google e Acesso Rápido por Biometria no Aplicativo Mobile

**Feature Branch**: `007-google-biometric-login`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "Agora preciso adicionar uma parte para login com o google e um com openid ou outro protocolo para fazer login com a digital depois de ter feito 1 vez com o google. O aplicativo perguntaria se gostaria de habilitar isso."

## Clarifications

### Session 2026-12-22

- Q: O botão "Continuar com Google" deve ser adicionado apenas no aplicativo mobile ou também na tela de login da versão web? → A: No aplicativo mobile e também na tela de login web (`apps/web`).
- Q: No aplicativo mobile, o convite para habilitar o acesso rápido com digital deve aparecer apenas após login com Google ou também para usuários que entraram com e-mail e senha? → A: Após qualquer login bem-sucedido no mobile (Google ou e-mail/senha).
- Q: Quando alguém clica em "Continuar com Google" usando um e-mail que ainda não possui cadastro na FonoGames, o que o sistema deve fazer? → A: Criar automaticamente uma conta de Usuário Autônomo (`AUTONOMO`) para e-mails novos.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Login com Conta Google (Mobile e Web) (Priority: P1)

Como usuário da plataforma (paciente, usuário autônomo ou profissional/administrador na web), quero poder entrar tocando em **"Continuar com Google"** usando minha conta Google, sem precisar digitar e-mail e senha manualmente, respeitando todas as regras de perfil e segurança da plataforma em cada canal.

**Why this priority**: É o pré-requisito obrigatório para toda a jornada — tanto para simplificar o acesso inicial quanto para habilitar o convite de acesso rápido por biometria após o primeiro login com Google.

**Independent Test**: Pode ser testada isoladamente tocando em "Continuar com Google" na tela de login com: (a) uma conta Google de um paciente já cadastrado, (b) uma conta Google nova (que deve entrar como usuário autônomo), (c) uma conta Google associada a um perfil administrativo/profissional (que deve ser bloqueada no mobile) e (d) cancelamento da janela de seleção do Google pelo usuário.

**Acceptance Scenarios**:

1. **Given** um usuário não autenticado na tela de login do aplicativo mobile, **When** ele toca em "Continuar com Google" e seleciona uma conta Google já vinculada a um perfil ativo de paciente ou autônomo, **Then** o aplicativo valida a identidade com a plataforma e direciona o usuário diretamente para a tela inicial do aplicativo.
2. **Given** um novo usuário cujo e-mail Google ainda não possui cadastro na plataforma, **When** ele conclui o login com Google no aplicativo mobile, **Then** a plataforma cria automaticamente seu cadastro no perfil de Usuário Autônomo (com e-mail já verificado pelo provedor) e libera acesso imediato ao aplicativo.
3. **Given** uma conta Google associada a um perfil Profissional ou Administrador, **When** o usuário tenta entrar pelo aplicativo mobile com essa conta, **Then** o aplicativo bloqueia a entrada com a mensagem orientando o uso do portal web e não mantém sessão ativa no aparelho.
4. **Given** o usuário tocou em "Continuar com Google" e fechou/cancelou a seleção de conta sem concluir, **When** ele retorna à tela de login, **Then** o aplicativo permanece na tela de login de forma limpa, sem exibir mensagem de erro alarmante e pronto para nova tentativa.
5. **Given** uma conta desativada/inativa vinculada ao e-mail Google, **When** o usuário tenta entrar com Google, **Then** o aplicativo impede o acesso com mensagem clara e não cria sessão local.

---

### User Story 2 - Convite Pós-Login para Habilitar Acesso com Digital / Biometria (Priority: P1)

Como usuário que acabou de concluir um login bem-sucedido no aplicativo mobile (com conta Google ou e-mail e senha) em um dispositivo com suporte a biometria, quero que o aplicativo me pergunte de forma clara e opcional se desejo habilitar o acesso rápido por impressão digital (ou biometria nativa do aparelho), para não precisar repetir o login completo nas próximas vezes.

**Why this priority**: Atende diretamente ao requisito central do usuário ("o aplicativo perguntaria se gostaria de habilitar isso") e transforma o primeiro login com Google em uma experiência fluida de reentrada segura.

**Independent Test**: Pode ser testada concluindo um login com Google em um dispositivo com biometria cadastrada, verificando a exibição do convite opcional ("Ativar acesso com digital" / "Agora não"), validando que aceitar exige uma confirmação biométrica imediata para concluir o vínculo e que recusar não volta a exibir o convite automaticamente nos próximos logins do mesmo usuário.

**Acceptance Scenarios**:

1. **Given** um usuário que concluiu o login com Google pela primeira vez em um dispositivo compatível com biometria (e ainda não habilitou nem recusou o convite), **When** o aplicativo finaliza a autenticação, **Then** antes ou logo ao entrar na área autenticada é apresentado um convite amigável perguntando se deseja habilitar o login rápido com a digital/biometria do aparelho, com as opções **"Ativar agora"** e **"Agora não"**.
2. **Given** o convite biométrico exibido após o login com Google, **When** o usuário escolhe **"Ativar agora"** e confirma sua digital/biometria no prompt nativo do aparelho, **Then** o aplicativo conclui o vínculo seguro da biometria com sua conta nesse dispositivo, exibe confirmação visual de ativação e segue para a tela principal.
3. **Given** o convite biométrico exibido após o login com Google, **When** o usuário escolhe **"Agora não"** (ou cancela a leitura da digital durante o convite), **Then** o aplicativo segue normalmente para a tela principal sem habilitar a biometria e registra a recusa para não insistir automaticamente a cada abertura (mantendo a opção disponível nas configurações do Perfil).
4. **Given** um dispositivo sem sensor biométrico ou sem digital/biometria cadastrada nas configurações do sistema, **When** o usuário conclui o login com Google, **Then** o aplicativo não exibe o convite biométrico e segue diretamente para a tela principal.

---

### User Story 3 - Reentrada Rápida com Digital / Biometria em Sessões Futuras (Priority: P1)

Como usuário que já habilitou o acesso por digital após entrar com o Google, quero ver na tela de login a opção de entrar com a digital/biometria após sair da conta ou após o encerramento automático por inatividade, autenticando-me em segundos com segurança validada pelo servidor.

**Why this priority**: Entrega o valor real da biometria no uso diário — pacientes e responsáveis abrem o app com frequência após o timeout de 30 minutos de inatividade e precisam de reentrada rápida sem perder a segurança clínica.

**Independent Test**: Pode ser testada habilitando a biometria após login Google, simulando logout ou expiração por inatividade (30 minutos), verificando que a tela de login exibe o botão "Entrar com digital" associado à conta vinculada, validando o acesso ao confirmar a digital e validando o fallback seguro em caso de cancelamento, falha biométrica ou revogação da conta no servidor.

**Acceptance Scenarios**:

1. **Given** um usuário com acesso biométrico previamente habilitado no dispositivo cuja sessão expirou por inatividade ou foi encerrada, **When** ele abre a tela de login do aplicativo, **Then** a tela exibe em destaque o botão **"Entrar com digital"** (indicando de forma segura o e-mail/nome da conta vinculada) ao lado das opções tradicionais ("Continuar com Google" e e-mail/senha).
2. **Given** o botão "Entrar com digital" visível na tela de login, **When** o usuário toca nele e confirma sua digital no prompt nativo do aparelho, **Then** o aplicativo valida a credencial com o servidor (confirmando que a conta continua ativa e autorizada) e autentica o usuário diretamente na tela inicial do aplicativo.
3. **Given** o prompt biométrico aberto durante a tentativa de reentrada, **When** o usuário cancela a leitura ou a digital não é reconhecida após as tentativas do aparelho, **Then** o aplicativo informa que é possível tentar novamente ou entrar usando "Continuar com Google" ou e-mail e senha, sem travar a tela.
4. **Given** uma conta cuja permissão foi revogada, desativada ou cujo vínculo biométrico foi invalidado no servidor após a ativação, **When** o usuário tenta "Entrar com digital", **Then** o servidor recusa a autenticação, o aplicativo limpa o vínculo biométrico local, exibe mensagem clara e solicita um novo login com Google ou e-mail/senha.

---

### User Story 4 - Gerenciamento da Biometria na Aba Perfil (Priority: P2)

Como usuário autenticado no aplicativo mobile, quero poder ativar ou desativar o acesso rápido por digital/biometria a qualquer momento na aba **Perfil**, para ter controle total sobre a segurança da minha conta no aparelho (especialmente em celulares compartilhados entre pais e filhos).

**Why this priority**: Permite que quem recusou o convite inicial ative a biometria depois e que quem usa aparelho compartilhado possa revogar o acesso biométrico instantaneamente.

**Independent Test**: Pode ser testada acessando a aba Perfil em um dispositivo compatível, alternando o controle de "Acesso com digital/biometria" para ativado (exigindo verificação biométrica) e depois para desativado (confirmando que o botão "Entrar com digital" desaparece da tela de login ao sair).

**Acceptance Scenarios**:

1. **Given** um usuário autenticado via Google que recusou o convite inicial (ou ainda não ativou a biometria) em um dispositivo compatível, **When** ele acessa a aba Perfil e ativa o controle "Acesso rápido com digital", **Then** o aplicativo solicita a confirmação da digital no aparelho e, após confirmada, ativa o recurso com feedback visual imediato.
2. **Given** um usuário com acesso biométrico ativo, **When** ele acessa a aba Perfil e desativa o controle "Acesso rápido com digital", **Then** o aplicativo revoga o vínculo biométrico local e remoto, e na próxima vez que ele sair do aplicativo a opção "Entrar com digital" não será mais exibida.
3. **Given** um usuário que faz login com outra conta no mesmo aparelho (trocando de usuário), **When** o novo login é concluído, **Then** qualquer vínculo biométrico da conta anterior é substituído ou removido com segurança, impedindo acesso cruzado entre contas no mesmo dispositivo.

---

### Edge Cases

- **Troca ou remoção de digitais no sistema operacional**: Se o usuário adicionar ou remover digitais nas configurações do celular após habilitar o recurso, o vínculo biométrico deve ser invalidado com segurança e o app deve orientar o usuário a entrar novamente com o Google e reativar a biometria.
- **Dispositivo sem suporte ou sem biometria cadastrada**: Ocultar o convite pós-login e o controle biométrico no Perfil (ou informar de forma clara que o aparelho não possui biometria configurada), sem causar erros.
- **Timeout de inatividade de 30 minutos**: O acesso biométrico não desativa o timeout de inatividade de 30 minutos exigido pela política de segurança; ao expirar, o usuário pode reentrar rapidamente usando a digital.
- **Sem conexão com a internet durante o login com Google ou biometria**: Exibir mensagem amigável de falha de conexão com opção de tentar novamente, sem apagar o vínculo biométrico já configurado localmente.
- **Conta de Paciente com troca obrigatória de senha**: Se um paciente criado pelo fonoaudiólogo entrar com Google (mesmo e-mail) enquanto possui pendência de fluxo obrigatório de conta, o sistema respeita as etapas de segurança exigidas pelo servidor antes de liberar o acesso ou o convite biométrico.
- **Múltiplas contas no mesmo celular (ex.: responsável e filho)**: O vínculo biométrico fica associado a uma única conta ativa por vez no dispositivo; ao entrar com outra conta, o vínculo anterior é limpo para evitar risco de acesso indevido.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Tanto a tela de login do aplicativo mobile quanto a tela de login da versão web MUST oferecer a opção **"Continuar com Google"** utilizando autenticação federada padrão (OpenID Connect / conta Google) integrada ao provedor de identidade oficial da plataforma, mantendo coexistência completa com o login tradicional por e-mail e senha (e preservando MFA obrigatório na web para perfis `ADMIN` e `PROFISSIONAL`).
- **FR-002**: Ao concluir a autenticação com Google, o aplicativo MUST sincronizar a identidade com o servidor da plataforma para validar/criar o perfil do usuário: contas já existentes são vinculadas e validadas conforme seu papel e status; contas novas (e-mail ainda não cadastrado) são criadas automaticamente como **Usuário Autônomo** (`AUTONOMO`).
- **FR-003**: O aplicativo mobile MUST continuar bloqueando perfis `ADMIN` e `PROFISSIONAL` (mesmo quando autenticados via Google) e contas inativas, sem persistir sessão ou vínculo biométrico local.
- **FR-004**: Imediatamente após qualquer login bem-sucedido no aplicativo mobile (via Google ou via e-mail e senha) em um dispositivo com suporte biométrico ativo, caso o usuário ainda não tenha habilitado a biometria nem recusado o convite anteriormente para aquela conta, o aplicativo MUST perguntar de forma opcional se o usuário deseja habilitar o acesso rápido por digital/biometria ("Ativar agora" ou "Agora não").
- **FR-005**: A habilitação do acesso biométrico MUST exigir confirmação biométrica bem-sucedida do usuário no dispositivo antes de registrar o vínculo seguro (baseado em chave/credencial autenticada por protocolo padrão de autenticação por chave de acesso / desafio criptográfico ou credencial protegida por hardware vinculada à conta).
- **FR-006**: Quando o acesso biométrico estiver habilitado para a conta no dispositivo, a tela de login MUST exibir a opção **"Entrar com digital"** após logout manual ou expiração por inatividade (30 minutos), exibindo a identificação resumida da conta vinculada e mantendo as opções alternativas de login ("Continuar com Google" e e-mail/senha).
- **FR-007**: A reentrada por biometria MUST validar a autenticidade da credencial e o status/permissão da conta no servidor antes de liberar a sessão — a biometria local isoladamente nunca deve conceder acesso sem validação de conta ativa e autorizada no servidor.
- **FR-008**: O aplicativo MUST permitir ativar ou desativar o acesso rápido por biometria a qualquer momento na aba **Perfil** (quando o dispositivo suportar biometria), revogando o vínculo local e remoto ao desativar.
- **FR-009**: O aplicativo MUST invalidar o vínculo biométrico anterior sempre que ocorrer troca de usuário no mesmo dispositivo, revogação de acesso/desativação de conta pelo servidor ou invalidação das credenciais biométricas do aparelho.
- **FR-010**: Todos os textos, botões, alertas e diálogos do fluxo de login Google e biometria MUST seguir a identidade visual oficial da plataforma (zero anúncios), respeitar alvos de toque mínimos de 48x48dp, fornecer rótulos semânticos para leitores de tela e oferecer feedback claro e não punitivo em cancelamentos ou falhas.

### Key Entities

- **Vínculo de Identidade Federada**: Associação entre a conta do usuário na plataforma e seu identificador único verificado pelo provedor Google (OpenID Connect), preservando e-mail verificado, perfil de acesso e status da conta.
- **Credencial de Acesso Biométrico do Dispositivo**: Registro seguro vinculando um dispositivo específico à conta do usuário após confirmação biométrica, contendo identificador da credencial/dispositivo, status (ativa ou revogada), data de criação e data do último uso, permitindo autenticação rápida por desafio seguro e revogação independente.
- **Preferência de Convite Biométrico**: Registro local por conta indicando se o usuário já aceitou ou recusou o convite pós-login para ativar a biometria naquele dispositivo, evitando exibições repetitivas indesejadas.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue realizar o primeiro login completo usando **"Continuar com Google"** em menos de 30 segundos em condições normais de conexão.
- **SC-002**: 100% dos usuários que concluem o primeiro login no mobile (Google ou e-mail/senha) em dispositivos compatíveis com biometria recebem o convite opcional para ativar o acesso por digital, e 0% dos dispositivos incompatíveis recebem o convite.
- **SC-003**: Um usuário com biometria habilitada consegue reentrar no aplicativo após expiração de sessão ou logout em menos de 5 segundos usando apenas a confirmação biométrica.
- **SC-004**: 100% das tentativas de acesso biométrico para contas desativadas, revogadas ou com perfil bloqueado no mobile (`ADMIN`/`PROFISSIONAL`) são recusadas pelo servidor e têm o vínculo local removido automaticamente.
- **SC-005**: 100% dos cenários de cancelamento (cancelar seleção Google, escolher "Agora não" no convite ou cancelar leitura da digital) permitem continuar usando o aplicativo normalmente pelas demais opções de login sem travamentos ou perda de estado.

## Assumptions

- O provedor de autenticação da plataforma já suporta login federado com Google (OpenID Connect) e será configurado com os identificadores de cliente Android/iOS necessários.
- O login com Google será disponibilizado no aplicativo mobile (`PACIENTE` e `AUTONOMO`) e na versão web (todos os perfis, respeitando MFA obrigatório para `ADMIN`/`PROFISSIONAL`); o acesso rápido por digital/biometria e o convite pós-login são recursos exclusivos do aplicativo mobile.
- O "acesso com digital" abrange a biometria nativa configurada pelo usuário no dispositivo (impressão digital no Android/iOS ou reconhecimento facial quando for o método biométrico principal do aparelho).
- A política de timeout de 30 minutos de inatividade e a regra de bloqueio de perfis clínicos (`ADMIN`/`PROFISSIONAL`) no mobile permanecem inalteradas.
- Para contas `PACIENTE` já cadastradas por um fonoaudiólogo com um endereço de e-mail Google (ex.: `@gmail.com`), o login com Google vincula-se à conta existente pelo e-mail verificado sem criar conta duplicada; para e-mails novos, cria-se conta `AUTONOMO`.
