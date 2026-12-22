# Feature Specification: Correção do Cadastro de Pacientes e Liberação Apenas de Jogos Existentes

**Feature Branch**: `005-fix-patient-registration`

**Created**: 2026-12-22

**Status**: Draft

**Input**: User description: "a parte de cadastrar um paciente não está funcionando. Precisamos ajustar isso. e ele deve mostrar só os jogos que realmente existem para dá acesso ao usuário."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Cadastrar paciente com persistência real e credenciais de acesso (Priority: P1)

Como fonoaudiólogo autenticado na plataforma, quero cadastrar um novo paciente informando seus dados pessoais, suas credenciais temporárias de acesso e os jogos liberados no plano terapêutico inicial, para que o paciente seja salvo permanentemente na minha carteira clínica e possa efetuar login e jogar com sua própria conta.

**Why this priority**: É o fluxo central reportado como quebrado. Sem persistência real do cadastro e criação efetiva de credenciais, o profissional não consegue incluir pacientes na plataforma nem habilitar o acesso remoto/clínico.

**Independent Test**: Pode ser testado de forma independente acessando a área de pacientes como fonoaudiólogo, abrindo o modal de cadastro, preenchendo os campos obrigatórios, selecionando ao menos um jogo existente, salvando o formulário e recarregando a página para confirmar que o paciente permanece listado com o plano terapêutico ativo e jogos liberados.

**Acceptance Scenarios**:

1. **Given** um fonoaudiólogo autenticado na tela de gestão de pacientes, **When** ele preenche nome, data de nascimento, faixa etária, e-mail de acesso, senha temporária válida e seleciona ao menos um jogo real disponível e confirma o cadastro, **Then** o sistema cria a conta do paciente vinculada à carteira desse profissional, cria seu plano terapêutico ativo com os jogos selecionados, exibe confirmação de sucesso e atualiza a listagem de pacientes persistida.
2. **Given** um paciente recém-cadastrado pelo fonoaudiólogo, **When** a página é recarregada ou o profissional abre o seletor de contexto clínico na tela de jogos, **Then** o paciente continua visível na carteira do profissional com os jogos liberados preservados.
3. **Given** um fonoaudiólogo tentando cadastrar um paciente com um e-mail já utilizado por outra conta, **When** ele submete o formulário, **Then** o sistema impede a duplicidade e exibe uma mensagem clara de erro sem fechar o formulário nem perder os dados preenchidos.
4. **Given** um fonoaudiólogo que preenche dados inválidos (campos obrigatórios vazios, e-mail inválido, senha fora da política mínima ou nenhum jogo selecionado), **When** ele tenta salvar, **Then** o sistema bloqueia o envio e exibe feedback específico junto a cada campo com erro.

---

### User Story 2 - Exibir somente jogos reais e ativos na seleção de acesso do paciente (Priority: P1)

Como fonoaudiólogo cadastrando um paciente, quero visualizar na etapa de liberação de jogos apenas os jogos que realmente existem e estão ativos no catálogo oficial da plataforma, para nunca prescrever jogos fictícios ou indisponíveis.

**Why this priority**: Faz parte direta da solicitação do usuário e evita inconsistência clínica e frustração do paciente ao acessar seu plano terapêutico.

**Independent Test**: Pode ser testado abrindo o modal de cadastro de paciente e comparando os jogos listados para seleção com o catálogo real de jogos ativos da plataforma, verificando que nenhum jogo fictício aparece e que cada jogo exibido corresponde exatamente a um jogo existente e ativo.

**Acceptance Scenarios**:

1. **Given** que o catálogo oficial possui jogos ativos cadastrados, **When** o fonoaudiólogo abre o modal de cadastro de paciente, **Then** a seção de jogos liberados exibe exclusivamente esses jogos reais e ativos, com nome, categoria, mecânica e quantidade de níveis disponíveis.
2. **Given** que o catálogo está sendo carregado ao abrir o modal, **When** os dados ainda não chegaram, **Then** o formulário exibe um indicador de carregamento estrutural na área de jogos sem mostrar jogos fictícios.
3. **Given** que ocorre falha temporária ao carregar o catálogo de jogos, **When** o fonoaudiólogo está no modal, **Then** é exibida uma mensagem clara de erro com opção de tentar novamente.
4. **Given** que um jogo inativo ou inexistente é enviado na tentativa de prescrição, **When** o cadastro é processado, **Then** o sistema rejeita a operação informando que um ou mais jogos selecionados não existem ou estão inativos.

---

### User Story 3 - Acessar e gerenciar a carteira real de pacientes no painel do profissional (Priority: P2)

Como fonoaudiólogo, quero acessar minha carteira real de pacientes diretamente pelo menu do painel profissional, consultar os pacientes vinculados exclusivamente a mim, ver quais jogos estão liberados para cada um e selecionar um paciente para atendimento presencial.

**Why this priority**: Atualmente o item "Meus Pacientes" do painel profissional não leva a uma tela funcional integrada à carteira real, e a visualização existente usava pacientes fictícios em memória.

**Independent Test**: Pode ser testado autenticando-se como fonoaudiólogo, clicando em "Meus Pacientes" no menu lateral, visualizando os estados de carregamento, lista vazia (quando não há pacientes) ou cards reais dos pacientes vinculados e alternando o contexto de atendimento para jogar com o paciente selecionado.

**Acceptance Scenarios**:

1. **Given** um fonoaudiólogo autenticado no painel profissional, **When** ele clica em "Meus Pacientes", **Then** é direcionado para a tela de gestão de pacientes exibindo apenas os pacientes pertencentes à sua carteira ativa.
2. **Given** um fonoaudiólogo que ainda não possui pacientes cadastrados, **When** ele acessa a tela de pacientes, **Then** o sistema exibe um estado vazio orientativo com botão para cadastrar o primeiro paciente (sem dados fictícios).
3. **Given** um fonoaudiólogo com pacientes cadastrados, **When** ele seleciona um paciente para atendimento e navega para os jogos, **Then** o contexto clínico desse paciente permanece ativo para registro das sessões presenciais.

---

### Edge Cases

- **Catálogo sem jogos ativos**: Se não houver nenhum jogo ativo cadastrado na plataforma, o modal de cadastro de paciente deve informar claramente que não há jogos disponíveis para liberação e impedir a conclusão do cadastro até que exista ao menos um jogo ativo.
- **Falha parcial na criação de conta**: Se a criação das credenciais de acesso no provedor de identidade for concluída, mas ocorrer erro ao salvar o prontuário/plano no banco de dados, o sistema deve desfazer a criação da conta de acesso para não deixar credenciais órfãs.
- **Tentativa de acesso por perfil não autorizado**: Usuários com perfil diferente de profissional (como paciente ou usuário autônomo) não podem listar nem cadastrar pacientes; qualquer tentativa deve ser negada com permissão insuficiente.
- **Data de nascimento futura ou inválida**: O formulário e o servidor devem rejeitar datas de nascimento no futuro ou em formato inválido.
- **Profissional sem perfil clínico complementar inicializado**: Caso um usuário com perfil profissional ainda não tenha seu registro complementar inicializado na base, o sistema deve garantir sua inicialização segura antes de vincular o paciente, sem falhar o cadastro.
- **Duplo clique no botão de salvar**: Enquanto o cadastro estiver em processamento, o botão de envio deve ficar desabilitado com indicador de carregamento para evitar criação duplicada.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: O sistema MUST permitir que apenas usuários autenticados com perfil profissional (`PROFISSIONAL`) cadastrem novos pacientes e listem pacientes da sua própria carteira.
- **FR-002**: O cadastro de paciente MUST exigir: nome completo (2 a 120 caracteres, sanitizado contra tags HTML), data de nascimento válida (não futura), faixa etária, e-mail válido e único (normalizado em minúsculas), senha temporária em conformidade com a política mínima de segurança (mínimo 8 caracteres, contendo letra maiúscula e minúscula) e ao menos um identificador de jogo real selecionado.
- **FR-003**: Ao cadastrar um paciente, o sistema MUST criar a conta de acesso do paciente com e-mail verificado e troca obrigatória de senha no primeiro acesso, registrar o perfil de paciente vinculado exclusivamente ao profissional autenticado e criar um plano terapêutico ativo contendo exclusivamente os jogos válidos selecionados.
- **FR-004**: O sistema MUST validar no servidor que todos os jogos informados no cadastro existem e estão ativos no catálogo oficial; caso qualquer jogo não exista ou esteja inativo, a operação MUST ser rejeitada sem criar o paciente.
- **FR-005**: O formulário de cadastro de paciente MUST carregar e exibir exclusivamente os jogos reais e ativos do catálogo oficial, removendo integralmente qualquer lista fixa ou fictícia de jogos.
- **FR-006**: A tela de gestão de pacientes MUST listar exclusivamente os pacientes persistidos na carteira do profissional autenticado, removendo integralmente qualquer lista fixa ou fictícia de pacientes.
- **FR-007**: A tela de gestão de pacientes e a área de jogos do modal MUST tratar explicitamente os estados de carregamento, vazio e erro (com ação de tentar novamente).
- **FR-008**: O menu principal do profissional MUST oferecer navegação funcional para a tela de gestão de pacientes, permitindo cadastrar novos pacientes, filtrar por nome e selecionar o paciente ativo para atendimento clínico.
- **FR-009**: Em caso de erro após a criação da credencial de acesso do paciente, o sistema MUST executar compensação (remoção da credencial recém-criada) para evitar contas órfãs.
- **FR-010**: Logs do sistema MUST NOT registrar a senha temporária do paciente nem dados sensíveis no payload de telemetria.

### Key Entities *(include if feature involves data)*

- **Paciente**: Pessoa vinculada a um único fonoaudiólogo responsável, associada a uma conta de acesso própria com perfil `PACIENTE`, contendo nome, data de nascimento e faixa etária.
- **Plano Terapêutico**: Plano clínico vinculado ao paciente e ao profissional responsável, com data de início e status (`ACTIVE`, `PAUSED`, `COMPLETED`), que determina quais jogos estão liberados para o paciente.
- **Jogo Liberado no Plano**: Relação entre um plano terapêutico ativo e um jogo real existente e ativo no catálogo da plataforma.
- **Jogo do Catálogo**: Atividade fonoaudiológica oficial cadastrada e ativa na plataforma, com nome, categoria, mecânica e quantidade de níveis ativos.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% dos pacientes cadastrados pelo formulário por um fonoaudiólogo são persistidos com sucesso e permanecem visíveis na carteira clínica e no seletor de atendimento após recarregar a página.
- **SC-002**: 100% dos jogos exibidos para liberação no modal de cadastro correspondem exclusivamente a jogos reais e ativos presentes no catálogo oficial da plataforma (zero jogos fictícios).
- **SC-003**: 100% das tentativas de cadastrar paciente com jogo inexistente/inativo, e-mail duplicado ou perfil não profissional são rejeitadas com mensagem clara e sem criação de registros parciais.
- **SC-004**: Um fonoaudiólogo consegue completar o fluxo completo (abrir tela de pacientes → cadastrar novo paciente → liberar jogos reais → visualizar paciente na lista) em menos de 1 minuto.

## Assumptions

- O cadastro inicial utiliza o modelo relacional já existente para usuários, profissionais, pacientes, planos terapêuticos e liberação de jogos, sem necessidade de alterar tabelas destrutivamente.
- Como o paciente recebe credenciais geradas pelo fonoaudiólogo (frequentemente sem caixa de entrada própria), a conta é provisionada com e-mail já marcado como verificado e com obrigação de troca de senha no primeiro acesso.
- O paciente recém-cadastrado terá acesso imediato apenas aos jogos liberados no seu plano terapêutico ativo, tanto na web quanto no aplicativo móvel.
- A edição posterior de dados do paciente e o gerenciamento avançado de múltiplos planos terapêuticos ficam fora do escopo desta correção e podem ser tratados em incremento futuro.
