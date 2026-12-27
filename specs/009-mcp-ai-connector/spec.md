# Feature Specification: Conector MCP para Assistentes de IA (Muse e compatíveis)

**Feature Branch**: `009-mcp-ai-connector`

**Created**: 2026-12-25

**Status**: Draft

**Input**: User description: "Preciso configurar um MCP para ajudar IAs como Muse a consultar informações. Preciso planejar quais funções o MCP terá para facilitar IAs como Muse conectar, e a conexão deve ser: o Muse cria um link de conectar, o usuário faz login e isso autentica o Muse ou a IA que o usuário quer utilizar." (O acesso de profissionais ao app mobile foi separado na feature `010-mobile-professional-access`.)

## Decisões de Alinhamento (Grill-Me 2026-12-25)

| # | Tema | Decisão |
|---|------|---------|
| D1 | Escopo | Spec dedicada ao conector MCP; acesso profissional no mobile vira a spec 010 |
| D2 | Perfis habilitados | `PROFISSIONAL`, `AUTONOMO` e `PACIENTE` (ADMIN fora da v1) |
| D3 | Capacidade | Leitura + escrita completa dentro do domínio de cada perfil |
| D4 | Controle de permissões | Dois níveis de autorização na tela de consentimento: **Leitura** (padrão) e **Escrita** (opt-in explícito) |
| D5 | Ações de alto risco | Exclusões sempre lógicas; arquivar paciente e gerar/resetar credenciais **não** são expostos à IA |
| D6 | Quem pode conectar | Qualquer IA compatível com o padrão aberto de conexão MCP, com auto-registro e consentimento nominal |
| D7 | Onde é feito o login | Página web do FonoGames (login atual + MFA obrigatório do profissional) + tela de consentimento |
| D8 | Duração da conexão | Expiração **por inatividade** com renovação transparente a cada uso: 30 dias sem uso para `PROFISSIONAL`, 90 dias para `PACIENTE`/`AUTONOMO`; aviso 7 dias antes; revogação manual e por eventos de segurança mantidas |
| D9 | Privacidade (LGPD) | Termo de responsabilidade na 1ª conexão do profissional + minimização de dados + auditoria de toda chamada |
| D10 | Catálogo de funções | Todos os grupos propostos (ver FR-030 a FR-062) |
| D11 | Ativação de pacientes (IA **e** painel) | **Convite por e-mail** vira o fluxo padrão de ativação de pacientes em todos os canais. Paciente criado pela IA fica "aguardando ativação" até o profissional conferir o e-mail e confirmar o envio no painel/app. E-mail de convite próprio (não o de "redefinir senha"), com reenvio em caso de expiração. Senha temporária fica apenas como alternativa no painel |
| D12 | Gestão das conexões | Tela "Conexões de IA" no web e no mobile com lista, revogação e histórico de 90 dias |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Conectar uma IA à conta FonoGames via link de login (Priority: P1)

Como usuário do FonoGames (profissional, paciente/responsável ou autônomo), quero adicionar o FonoGames como conector dentro da minha IA preferida (ex.: Muse), clicar no link de conexão gerado por ela, fazer login com minha conta FonoGames e aprovar o acesso, para que a IA passe a consultar meus dados sem que eu precise compartilhar minha senha com ela.

**Why this priority**: Sem a conexão autenticada nenhuma outra função existe. É a porta de entrada e o principal requisito de segurança da feature.

**Independent Test**: Adicionar o endereço do conector FonoGames em um cliente de IA compatível, seguir o link gerado, autenticar-se, aprovar o consentimento e verificar que a IA consegue executar uma função simples de leitura (ex.: "quem sou eu"), e que a conexão aparece na lista de conexões do usuário.

**Acceptance Scenarios**:

1. **Given** um usuário com conta ativa e uma IA compatível ainda não conectada, **When** o usuário adiciona o conector na IA, **Then** a IA apresenta um link que abre a página de login do FonoGames identificando o nome da IA solicitante.
2. **Given** a página de login aberta pelo link, **When** o usuário se autentica (com MFA quando for profissional), **Then** é exibida uma tela de consentimento com o nome da IA, o perfil do usuário, a opção "Leitura" pré-selecionada e a opção "Escrita" desmarcada.
3. **Given** a tela de consentimento, **When** o usuário aprova, **Then** a IA é redirecionada de volta como conectada e passa a executar funções no limite dos níveis aprovados.
4. **Given** a tela de consentimento, **When** o usuário recusa ou fecha a página, **Then** nenhuma conexão é criada e a IA recebe uma indicação de acesso negado.
5. **Given** um profissional conectando uma IA pela primeira vez, **When** chega à tela de consentimento, **Then** ele precisa aceitar o termo de responsabilidade sobre compartilhamento de dados de saúde com terceiros antes de aprovar.
6. **Given** um usuário com conta inativa ou um perfil `ADMIN`, **When** tenta concluir a conexão, **Then** o sistema bloqueia com mensagem orientativa e nenhuma conexão é criada.

---

### User Story 2 - Profissional consulta a carteira de pacientes pela IA (Priority: P1)

Como fonoaudiólogo, quero perguntar à minha IA coisas como "como foi a evolução da Ana nas últimas 4 semanas?" ou "quais pacientes não cumpriram a meta semanal?", para preparar sessões e relatórios mais rápido.

**Why this priority**: É o principal valor de negócio da feature: transformar os dados clínicos já registrados em respostas úteis em linguagem natural.

**Independent Test**: Com uma conexão de leitura ativa de um profissional, solicitar à IA a lista de pacientes, o histórico de sessões e as métricas de um paciente e comparar com o que aparece no painel web.

**Acceptance Scenarios**:

1. **Given** um profissional com conexão de leitura, **When** a IA solicita a lista/busca de pacientes, **Then** recebe apenas pacientes ativos da carteira desse profissional.
2. **Given** a mesma conexão, **When** a IA solicita ficha resumida, plano terapêutico ativo, histórico de sessões, métricas por jogo/nível ou adesão à meta semanal de um paciente da carteira, **Then** recebe os dados equivalentes aos exibidos no painel, sem CPF nem contatos do responsável.
3. **Given** a mesma conexão, **When** a IA tenta acessar um paciente de outro profissional (mesmo informando o identificador correto), **Then** o sistema nega o acesso sem revelar se o paciente existe.
4. **Given** a mesma conexão, **When** a IA solicita um resumo de evolução de um paciente em um período ou um comparativo entre pacientes da carteira, **Then** recebe dados consolidados (totais, taxas de acerto, tempo médio, tendência) restritos à carteira.

---

### User Story 3 - Profissional executa ações clínicas pela IA (Priority: P2)

Como fonoaudiólogo que autorizou o nível "Escrita", quero pedir à IA para cadastrar um novo paciente, ajustar o plano terapêutico, prescrever ou remover jogos e configurar a meta semanal, para agilizar tarefas administrativas.

**Why this priority**: Amplia o valor da integração, mas depende da conexão (US1) e envolve maior risco, portanto vem após a leitura.

**Independent Test**: Com conexão de escrita, pedir à IA para cadastrar um paciente fictício, prescrever um jogo e definir a meta semanal; verificar no painel web os registros criados, o paciente em "aguardando ativação" (sem nenhum e-mail enviado) e o histórico de ações da conexão.

**Acceptance Scenarios**:

1. **Given** uma conexão apenas de leitura, **When** a IA tenta qualquer função de escrita, **Then** a operação é negada com indicação de que o usuário precisa reconectar autorizando "Escrita".
2. **Given** uma conexão com escrita, **When** a IA cadastra um paciente com e-mail do responsável, **Then** o paciente é criado na carteira do profissional com status "aguardando ativação", **nenhum e-mail é enviado** e a IA informa ao usuário que ele precisa conferir e confirmar o convite no painel/app; nenhuma senha ou link de acesso é retornado à IA.
3. **Given** uma conexão com escrita, **When** a IA edita dados do paciente, cria/edita o plano terapêutico, prescreve/remove jogo do plano ou configura a meta semanal, **Then** as alterações ficam visíveis no painel web e no app imediatamente, aplicando as mesmas validações das telas.
4. **Given** qualquer conexão, **When** a IA tenta arquivar/excluir paciente ou gerar/resetar credenciais, **Then** a função não está disponível e a IA é orientada a direcionar o usuário ao painel web/app.
5. **Given** uma remoção de jogo do plano feita pela IA, **When** a operação é concluída, **Then** o vínculo é desativado logicamente, preservando o histórico clínico.

---

### User Story 4 - Paciente/responsável e autônomo consultam o próprio progresso (Priority: P2)

Como paciente (ou responsável legal) ou usuário autônomo, quero perguntar à IA "quantas práticas faltam esta semana?" ou "em quais jogos estou indo melhor?", e ajustar meus lembretes, para acompanhar minha rotina de forma simples.

**Why this priority**: Estende o valor a todos os perfis do app, mas o público-alvo principal da v1 é o profissional.

**Independent Test**: Com conexão de um paciente, pedir à IA os jogos liberados, histórico, progresso e meta semanal e comparar com o app; com escrita, alterar a preferência de lembrete e verificar no app.

**Acceptance Scenarios**:

1. **Given** um paciente conectado, **When** a IA consulta jogos disponíveis, **Then** recebe somente os jogos liberados no seu plano terapêutico.
2. **Given** um autônomo conectado, **When** a IA consulta jogos disponíveis, **Then** recebe o catálogo completo.
3. **Given** um paciente ou autônomo conectado, **When** a IA consulta histórico, progresso ou meta semanal, **Then** recebe apenas os próprios dados.
4. **Given** uma conexão com escrita de paciente/autônomo, **When** a IA ajusta preferências de lembrete/meta semanal permitidas ao perfil, **Then** a alteração é aplicada; tentativas de alterar plano terapêutico ou dados de outros usuários são negadas.

---

### User Story 5 - Gerenciar e revogar conexões de IA (Priority: P2)

Como usuário, quero ver na tela "Conexões de IA" (web e mobile) quais IAs têm acesso à minha conta, o que fizeram, quando expiram por falta de uso e revogar qualquer uma.

**Why this priority**: Contrapartida obrigatória de segurança para conexões de longa duração e para conformidade com a LGPD.

**Independent Test**: Conectar duas IAs, executar algumas funções, abrir a tela de conexões, conferir lista e histórico, revogar uma e verificar que a próxima chamada dela é negada enquanto a outra segue funcionando.

**Acceptance Scenarios**:

1. **Given** um usuário com IAs conectadas, **When** abre "Conexões de IA", **Then** vê para cada uma: nome da IA, níveis autorizados, data da conexão, data do último uso e "expira em X dias se não for usada".
2. **Given** uma conexão listada, **When** o usuário abre o histórico, **Then** vê as ações executadas pela IA nos últimos 90 dias (data/hora, função, tipo leitura/escrita, paciente afetado quando aplicável, resultado).
3. **Given** uma conexão listada, **When** o usuário revoga, **Then** a próxima chamada daquela IA é negada e ela precisa de um novo fluxo de login para voltar.
4. **Given** o usuário troca a senha, tem a conta desativada ou faz "sair de todos os dispositivos", **When** isso ocorre, **Then** todas as conexões de IA do usuário são revogadas automaticamente.
5. **Given** uma conexão de profissional usada regularmente, **When** a IA faz chamadas ao longo de vários meses (sempre com intervalos menores que 30 dias), **Then** a conexão nunca expira e o usuário nunca precisa refazer login.
6. **Given** uma conexão de profissional sem uso há 23 dias, **When** o sistema verifica conexões próximas da expiração, **Then** o usuário recebe aviso (e-mail ou push) de que a conexão com aquela IA expira em 7 dias por falta de uso.
7. **Given** uma conexão sem uso além do limite do perfil (30 dias profissional / 90 dias paciente ou autônomo), **When** a IA tenta uma nova chamada, **Then** o acesso é negado, a conexão aparece como "expirada" no histórico e a IA orienta o usuário a reconectar pelo link de login.

---

### User Story 6 - Catálogo de jogos e conteúdo terapêutico (Priority: P3)

Como qualquer usuário conectado, quero que a IA consulte o catálogo de jogos (habilidades, objetivos terapêuticos, níveis) e as áreas terapêuticas, para receber sugestões contextualizadas.

**Why this priority**: Dado não sensível e de apoio; agrega contexto às demais funções.

**Independent Test**: Pedir à IA a lista de jogos de uma área terapêutica e os detalhes de um jogo, comparando com o catálogo do painel.

**Acceptance Scenarios**:

1. **Given** qualquer conexão ativa, **When** a IA lista jogos ou áreas terapêuticas, **Then** recebe apenas conteúdo ativo/publicado.
2. **Given** qualquer conexão ativa, **When** a IA solicita os detalhes de um jogo, **Then** recebe descrição, habilidades, objetivos terapêuticos e níveis.

---

### User Story 7 - Ativação de pacientes por convite por e-mail (Priority: P2)

Como fonoaudiólogo, quero que todo paciente novo (cadastrado por mim no painel ou pela IA) receba um convite por e-mail para o responsável criar a própria senha. Pacientes criados pela IA só recebem o convite depois que eu confiro o e-mail e confirmo. Assim nenhum acesso vai para o destinatário errado e eu não preciso conhecer nem repassar senhas.

**Why this priority**: É a salvaguarda que torna seguro o cadastro via IA (US3) e unifica a jornada de ativação em todos os canais.

**Independent Test**: Cadastrar um paciente pelo painel e outro pela IA; verificar que o do painel recebe o convite na hora, que o da IA fica "aguardando confirmação" até o profissional confirmar, que o responsável cria a senha pelo link e entra no app, e que um link expirado leva à orientação de pedir novo convite.

**Acceptance Scenarios**:

1. **Given** um profissional cadastrando paciente pelo painel, **When** salva com o e-mail do responsável, **Then** o convite é enviado e o paciente aparece como "convite enviado".
2. **Given** um paciente criado pela IA em "aguardando confirmação", **When** o profissional confere/corrige o e-mail e confirma no painel ou no app, **Then** o convite é enviado e o status muda para "convite enviado".
3. **Given** um convite recebido, **When** o responsável abre o link dentro da validade e cria a senha, **Then** a conta fica ativa e ele consegue entrar no app ou no web sem precisar trocar a senha.
4. **Given** um convite expirado ou já usado, **When** o responsável abre o link, **Then** vê orientação para pedir novo convite; quando o profissional reenvia, apenas o link novo funciona.
5. **Given** o profissional no painel, **When** escolhe a alternativa "definir senha temporária", **Then** o fluxo atual (senha temporária com troca obrigatória no primeiro acesso) continua disponível.

---

### Edge Cases

- Profissional sem MFA configurado tenta conectar: deve concluir a configuração de MFA antes de chegar ao consentimento.
- Usuário já tem a mesma IA conectada e conecta novamente: a nova autorização substitui a anterior (uma conexão ativa por IA por usuário), atualizando os níveis.
- Paciente sai da carteira do profissional (transferido/arquivado): passa imediatamente a não ser acessível pela IA do profissional.
- Usuário com `mustChangePassword` pendente: deve trocar a senha antes de concluir a conexão.
- IA solicita volume excessivo (ex.: exportar todos os dados em loop): chamadas são limitadas por conexão e o excesso é recusado com indicação de tentar mais tarde.
- Busca de paciente sem resultados ou paciente sem sessões: a resposta indica claramente "nenhum resultado", não erro.
- Cadastro de paciente (IA ou painel) com e-mail já registrado: recusado com mensagem clara, sem revelar a qual conta o e-mail pertence.
- IA cadastra paciente com e-mail digitado errado: o profissional detecta na conferência, corrige o e-mail e só então confirma o convite; nenhum dado chega ao destinatário errado.
- Falha no envio do e-mail de convite: paciente permanece "aguardando ativação" com indicação de falha, e o profissional pode reenviar.
- Responsável abre o convite após a expiração do link: vê página orientando a pedir novo convite ao profissional; o profissional reenvia e o link anterior é invalidado.
- Responsável não recebe/encontra o convite: o profissional pode reenviar ou, no painel, usar a alternativa de senha temporária.
- Paciente "aguardando ativação" há muito tempo: continua visível na carteira com destaque, sem expirar o cadastro clínico.
- Pacientes já existentes ativados por senha temporária: não são afetados pela mudança de fluxo.
- Cliente de IA se registra com nome enganoso (ex.: imitando outra marca): a tela de consentimento mostra também o domínio de retorno da IA para o usuário conferir.
- Conexão expira por inatividade enquanto o usuário está no meio de uma conversa com a IA: a IA recebe resposta clara de "conexão expirada" e oferece novo link; nenhum dado parcial é gravado.
- Usuário reconecta a mesma IA após expiração: cria-se nova conexão (FR-009) e o contador de inatividade recomeça.
- Usuário que muda de perfil durante uma conexão ativa: conexão revogada (FR-021), não apenas reajustada ao novo prazo.
- Link de conexão expirado ou reutilizado: usuário vê mensagem para reiniciar a conexão pela IA.
- Usuário menor de idade (paciente): a conexão é feita com as credenciais administradas pelo responsável legal, conforme regra atual do app.

## Requirements *(mandatory)*

### Functional Requirements

#### Conexão e Autenticação

- **FR-001**: O sistema MUST disponibilizar um endereço público único de conector MCP que qualquer IA compatível possa adicionar.
- **FR-002**: O sistema MUST permitir que IAs compatíveis se auto-registrem e iniciem o fluxo de autorização sem cadastro manual prévio, seguindo o padrão aberto de autorização do protocolo MCP.
- **FR-003**: O fluxo MUST levar o usuário a uma página web do FonoGames onde ele se autentica com sua conta existente; a IA NUNCA recebe a senha do usuário.
- **FR-004**: O sistema MUST exigir MFA na autorização para perfis `PROFISSIONAL`, conforme a política atual da plataforma.
- **FR-005**: O sistema MUST exibir tela de consentimento com nome e domínio de retorno da IA, perfil do usuário e os níveis "Leitura" (pré-selecionado e obrigatório) e "Escrita" (opt-in, desmarcado por padrão).
- **FR-006**: Na primeira conexão de um `PROFISSIONAL`, o sistema MUST exigir aceite de termo de responsabilidade sobre compartilhamento de dados de saúde com IAs de terceiros e registrar data/hora e versão do termo aceito.
- **FR-007**: O sistema MUST bloquear a conexão de contas inativas, contas `ADMIN` e contas com troca de senha obrigatória pendente.
- **FR-008**: As conexões MUST expirar por inatividade: após **30 dias sem uso** para `PROFISSIONAL` e **90 dias sem uso** para `PACIENTE`/`AUTONOMO`. Cada chamada bem-sucedida MUST renovar o prazo de forma transparente, sem exigir novo login enquanto a conexão estiver em uso. Revogação manual e por eventos de segurança (FR-021) continuam valendo a qualquer momento.
- **FR-008a**: O sistema MUST avisar o usuário (e-mail e/ou push, conforme canais disponíveis) **7 dias antes** de uma conexão expirar por inatividade, informando o nome da IA e como mantê-la ativa.
- **FR-008b**: Conexões expiradas MUST ser marcadas com motivo "expirada por inatividade", permanecer visíveis no histórico pelo período de auditoria e exigir novo fluxo de login para reativação.
- **FR-009**: O sistema MUST manter no máximo uma conexão ativa por combinação usuário + IA; reconectar substitui a anterior.
- **FR-010**: Toda chamada MUST ser autorizada com a identidade e o perfil do usuário obtidos da base do FonoGames, nunca de parâmetros enviados pela IA.

#### Gestão, Auditoria e Segurança

- **FR-020**: Web e mobile MUST oferecer a tela "Conexões de IA" com nome da IA, níveis autorizados, data de conexão, último uso, dias restantes até a expiração por inatividade e ação de revogar.
- **FR-021**: O sistema MUST revogar automaticamente todas as conexões do usuário em: troca de senha, desativação da conta, logout global e mudança de perfil.
- **FR-022**: O sistema MUST registrar em trilha de auditoria toda chamada feita por uma IA (usuário, IA, função, tipo leitura/escrita, paciente afetado, resultado, data/hora), sem registrar conteúdo clínico sensível nem credenciais.
- **FR-023**: O usuário MUST conseguir visualizar o histórico de ações de cada conexão dos últimos 90 dias.
- **FR-024**: O sistema MUST limitar a taxa de chamadas por conexão e recusar o excedente com mensagem orientativa.
- **FR-025**: Funções de escrita MUST ser negadas para conexões sem o nível "Escrita", com mensagem orientando reconexão.
- **FR-026**: As respostas MUST aplicar minimização de dados: nunca incluir CPF, telefone/endereço/contatos do responsável, senhas, links de acesso ou dados de outros usuários.
- **FR-027**: As funções MUST NOT expor: arquivamento/exclusão de pacientes, geração/reset de credenciais, confirmação ou reenvio de convites de ativação, gestão de MFA/biometria, funções administrativas (`ADMIN`) e exportação integral de prontuário.
- **FR-028**: Qualquer remoção realizada via IA MUST ser lógica, preservando o histórico clínico.
- **FR-029**: Cada função MUST ter nome e descrição claros em português e inglês, com parâmetros e retornos documentados, para que a IA saiba quando e como usá-la.

#### Funções – Todos os perfis

- **FR-030**: `meu_perfil` – retorna nome de exibição, perfil e níveis autorizados da conexão atual.
- **FR-031**: `listar_jogos` – lista jogos ativos com filtros por área terapêutica, habilidade e mecânica (para `PACIENTE`, apenas os liberados no plano).
- **FR-032**: `detalhar_jogo` – retorna descrição, habilidades, objetivos terapêuticos e níveis de um jogo.
- **FR-033**: `listar_areas_terapeuticas` – lista áreas terapêuticas, habilidades e objetivos ativos.

#### Funções – `PROFISSIONAL` (Leitura)

- **FR-040**: `buscar_pacientes` – lista/busca pacientes ativos da carteira por nome, com paginação.
- **FR-041**: `ficha_paciente` – ficha resumida (nome, idade, data de início, status, observações clínicas não sensíveis permitidas).
- **FR-042**: `plano_terapeutico_paciente` – plano ativo com jogos prescritos, níveis e status.
- **FR-043**: `historico_sessoes_paciente` – sessões em um período com origem (clínica/casa), jogo, nível, acertos, erros, duração e status.
- **FR-044**: `metricas_desempenho_paciente` – desempenho consolidado por jogo/nível (taxa de acerto, tempo de reação médio, evolução).
- **FR-045**: `adesao_meta_semanal` – meta semanal configurada e cumprimento por semana de um paciente ou da carteira.

#### Funções – `PROFISSIONAL` (Relatórios)

- **FR-046**: `resumo_evolucao_paciente` – resumo estruturado de evolução de um paciente em um período (indicadores, tendência, destaques e pontos de atenção).
- **FR-047**: `comparativo_carteira` – comparativo de indicadores entre pacientes da carteira (adesão, sessões, acerto), sem dados de outros profissionais.

#### Funções – `PROFISSIONAL` (Escrita, requer nível "Escrita")

- **FR-050**: `cadastrar_paciente` – cria paciente na carteira com status "aguardando ativação"; MUST NOT enviar nenhum e-mail nem retornar senha/link à IA; a resposta MUST orientar que o profissional confira e confirme o convite no painel/app (FR-070).
- **FR-051**: `atualizar_paciente` – edita dados cadastrais permitidos do paciente.
- **FR-052**: `salvar_plano_terapeutico` – cria ou edita o plano terapêutico (objetivos, status ativo/pausado/concluído).
- **FR-053**: `prescrever_jogo` – adiciona jogo (e nível inicial) ao plano do paciente.
- **FR-054**: `remover_jogo_do_plano` – desativa logicamente um jogo do plano.
- **FR-055**: `configurar_meta_semanal` – define dias, horário e ativação da meta semanal do paciente.
- **FR-056**: Todas as funções de escrita MUST aplicar as mesmas validações e regras de negócio das telas web/app.
- **FR-057**: O sistema MUST limitar a quantidade de pacientes cadastrados por conexão de IA em uma janela de tempo (padrão: 10 por hora), recusando o excedente.

#### Ativação de Pacientes por Convite (IA e Painel)

- **FR-070**: Pacientes criados pela IA MUST permanecer "aguardando ativação" até o profissional responsável conferir (e, se necessário, corrigir) o e-mail e confirmar o envio do convite no painel web ou no app; o envio MUST exigir ação humana explícita.
- **FR-071**: O cadastro de paciente pelo painel MUST usar o convite por e-mail como fluxo padrão; a definição de senha temporária pelo profissional MUST permanecer disponível apenas como alternativa explícita no painel (ex.: atendimento presencial sem acesso ao e-mail).
- **FR-072**: O convite MUST ser um e-mail próprio de boas-vindas (não o de "redefinir senha"), em português, identificando o profissional que cadastrou, o nome do paciente e contendo link seguro para o responsável criar a própria senha; o e-mail MUST NOT conter dados clínicos.
- **FR-073**: O link do convite MUST ser de uso único e expirar (padrão: 72 horas); ao abrir um link expirado ou já usado, o responsável MUST ver orientação para solicitar novo convite ao profissional.
- **FR-074**: O profissional MUST poder reenviar o convite pelo painel/app; cada reenvio MUST invalidar os links anteriores.
- **FR-075**: O painel e o app MUST exibir o status de ativação de cada paciente: aguardando confirmação (criado pela IA), convite enviado, convite expirado, falha no envio, ativado.
- **FR-076**: Ao concluir a criação de senha pelo link, a conta do paciente MUST ficar ativa e com e-mail verificado, sem exigir troca de senha no primeiro login; o responsável MUST conseguir entrar em seguida no app ou no web.
- **FR-077**: Pacientes já ativados antes desta feature (via senha temporária) MUST NOT ser afetados.

#### Funções – `PACIENTE` e `AUTONOMO`

- **FR-060**: `meu_historico` – minhas sessões em um período.
- **FR-061**: `meu_progresso` – meu desempenho consolidado e minha meta semanal (cumprido/faltante).
- **FR-062**: `ajustar_lembretes` (requer "Escrita") – altera preferências de lembrete permitidas ao perfil (ex.: ativar/desativar notificações), sem alterar o plano definido pelo profissional.

### Key Entities *(include if feature involves data)*

- **Cliente de IA (AI Client)**: IA auto-registrada; nome exibido, domínio(s) de retorno autorizados, data de registro, situação (ativo/bloqueado).
- **Conexão de IA (AI Connection)**: autorização de um usuário para um cliente de IA; níveis concedidos (leitura/escrita), data de criação, último uso, data prevista de expiração por inatividade, indicação de aviso de expiração enviado, situação (ativa/revogada/expirada), motivo e data de encerramento.
- **Aceite de Termo de IA (AI Consent Acceptance)**: registro do aceite do termo de responsabilidade pelo profissional; versão do termo e data/hora.
- **Registro de Auditoria de IA (AI Audit Entry)**: cada chamada feita por uma conexão; função, tipo, paciente afetado (quando houver), resultado e data/hora; retido por no mínimo 90 dias visíveis ao usuário.
- **Convite de Ativação (Activation Invite)**: convite de um paciente; e-mail de destino, origem do cadastro (IA/painel), profissional que confirmou, status (aguardando confirmação/enviado/expirado/falha/aceito), datas de envio, expiração e aceite; apenas o convite mais recente é válido.
- **Entidades existentes reutilizadas**: Usuário, Profissional, Paciente (ganha status de ativação), Plano Terapêutico, Jogo/Nível, Sessão de Jogo, Meta Semanal.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Um usuário consegue conectar uma IA compatível ao FonoGames (do clique no link até a IA confirmar conexão) em menos de 2 minutos, sem suporte.
- **SC-002**: 100% das tentativas de acessar pacientes de outra carteira, ou de executar escrita sem o nível "Escrita", são negadas nos testes de segurança.
- **SC-003**: Uma conexão revogada tem 100% das chamadas seguintes negadas em até 1 minuto após a revogação.
- **SC-004**: 100% das chamadas feitas por IAs aparecem no histórico de auditoria visível ao usuário.
- **SC-005**: Nenhuma resposta enviada a IAs contém CPF, contatos do responsável, senhas ou links de acesso (verificado por testes automatizados em todas as funções).
- **SC-006**: 95% das consultas de leitura retornam ao usuário em menos de 3 segundos.
- **SC-007**: Em teste com profissionais, ao menos 80% conseguem obter o resumo de evolução de um paciente pela IA na primeira tentativa.
- **SC-008**: 0% de conexões em uso regular (intervalo entre usos menor que o limite do perfil) exigem novo login; 100% das conexões que ultrapassam o limite de inatividade são negadas na chamada seguinte.
- **SC-009**: 100% das conexões que chegam a 7 dias da expiração geram aviso ao usuário.
- **SC-010**: 0 e-mails de convite são enviados sem confirmação explícita do profissional para pacientes criados pela IA.
- **SC-011**: Pelo menos 80% dos convites enviados resultam em conta ativada em até 7 dias.
- **SC-012**: O responsável conclui a criação de senha a partir do convite em menos de 2 minutos.

## Assumptions

- "Muse" é tratado como um exemplo de IA compatível; nenhuma integração exclusiva com um fornecedor específico será construída — o conector segue o padrão aberto do protocolo MCP.
- A página de login/consentimento será servida pelo frontend web existente, reutilizando o provedor de identidade atual e o MFA já implementado.
- O convite exige um serviço de envio de e-mail transacional com template próprio (hoje inexistente na plataforma); a escolha do provedor fica para o plano. O link seguro de criação de senha é gerado pelo provedor de identidade atual e entregue dentro desse e-mail.
- A mudança do cadastro pelo painel para convite por e-mail (FR-071) faz parte desta feature por decisão do produto, para manter uma única jornada de ativação.
- A tela "Conexões de IA" no mobile é entregue para os perfis hoje suportados no app (paciente/autônomo); para profissionais no mobile, depende da feature `010-mobile-professional-access`.
- Limites de taxa padrão seguem a política da plataforma (100 req/min global por conexão, limite mais estrito em funções de escrita), refinados no plano.
- Prazos de inatividade (30/90 dias) e antecedência do aviso (7 dias) são configuráveis pela operação da plataforma sem nova spec; os valores acima são os padrões da v1.
- Retenção da auditoria: 90 dias visíveis ao usuário; retenção interna estendida segue a política de backup/LGPD vigente.
- Pequenos ajustes de vocabulário dos nomes de funções (FR-030 a FR-062) podem ocorrer no plano, mantendo o escopo.
- Fora de escopo na v1: perfil `ADMIN`, funções destrutivas/sensíveis (FR-027), execução de jogos pela IA, allowlist manual de IAs e cobrança/planos pagos ligados ao uso de IA.
