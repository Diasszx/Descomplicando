-- =============================================================================
-- FonoGames — Schema DDL PostgreSQL (Neon Database)
-- Compatível com Neon Database, Prisma e Drizzle ORM
-- =============================================================================

-- 1. Habilitar extensão para UUID se necessário
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Enums
DO $$ BEGIN
    CREATE TYPE perfil_usuario AS ENUM ('ADMIN', 'FONOAUDIOLOGO', 'PACIENTE', 'AUTONOMO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE status_plano AS ENUM ('ATIVO', 'CONCLUIDO', 'PAUSADO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE origem_sessao AS ENUM ('CLINICA_PRESENCIAL', 'CASA_REMOTO', 'TESTE_PROFISSIONAL_AUTONOMO');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. Tabela de Health Check
CREATE TABLE IF NOT EXISTS system_health_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    checked_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'ok'
);

-- 4. Tabela: USUARIOS
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    perfil perfil_usuario NOT NULL DEFAULT 'PACIENTE',
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Tabela: PROFISSIONAIS
CREATE TABLE IF NOT EXISTS profissionais (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    registro_profissional VARCHAR(30) NOT NULL,
    telefone VARCHAR(20)
);

-- 6. Tabela: PACIENTES
CREATE TABLE IF NOT EXISTS pacientes (
    id BIGSERIAL PRIMARY KEY,
    usuario_id BIGINT UNIQUE NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    fonoaudiologo_id BIGINT NOT NULL REFERENCES profissionais(id) ON DELETE RESTRICT,
    nome VARCHAR(150) NOT NULL,
    data_nascimento DATE NOT NULL,
    faixa_etaria VARCHAR(30) NOT NULL,
    criado_em TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Tabela: AREAS_TERAPEUTICAS
CREATE TABLE IF NOT EXISTS areas_terapeuticas (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL
);

-- 8. Tabela: HABILIDADES
CREATE TABLE IF NOT EXISTS habilidades (
    id BIGSERIAL PRIMARY KEY,
    area_id BIGINT NOT NULL REFERENCES areas_terapeuticas(id) ON DELETE CASCADE,
    nome VARCHAR(150) NOT NULL
);

-- 9. Tabela: OBJETIVOS
CREATE TABLE IF NOT EXISTS objetivos (
    id BIGSERIAL PRIMARY KEY,
    habilidade_id BIGINT NOT NULL REFERENCES habilidades(id) ON DELETE CASCADE,
    descricao TEXT NOT NULL
);

-- 10. Tabela: EXERCICIOS
CREATE TABLE IF NOT EXISTS exercicios (
    id BIGSERIAL PRIMARY KEY,
    objetivo_id BIGINT NOT NULL REFERENCES objetivos(id) ON DELETE CASCADE,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT
);

-- 11. Tabela: JOGOS
CREATE TABLE IF NOT EXISTS jogos (
    id BIGSERIAL PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    tipo_mecanica VARCHAR(50) NOT NULL,
    descricao TEXT
);

-- 12. Tabela: JOGO_EXERCICIO (N:N)
CREATE TABLE IF NOT EXISTS jogo_exercicio (
    jogo_id BIGINT NOT NULL REFERENCES jogos(id) ON DELETE CASCADE,
    exercicio_id BIGINT NOT NULL REFERENCES exercicios(id) ON DELETE CASCADE,
    PRIMARY KEY (jogo_id, exercicio_id)
);

-- 13. Tabela: NIVEIS
CREATE TABLE IF NOT EXISTS niveis (
    id BIGSERIAL PRIMARY KEY,
    jogo_id BIGINT NOT NULL REFERENCES jogos(id) ON DELETE CASCADE,
    nivel INT NOT NULL,
    configuracao JSONB NOT NULL
);

-- 14. Tabela: PLANOS_TERAPEUTICOS
CREATE TABLE IF NOT EXISTS planos_terapeuticas (
    id BIGSERIAL PRIMARY KEY,
    paciente_id BIGINT NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
    profissional_id BIGINT NOT NULL REFERENCES profissionais(id) ON DELETE RESTRICT,
    data_inicio DATE NOT NULL DEFAULT CURRENT_DATE,
    status status_plano NOT NULL DEFAULT 'ATIVO'
);

-- 15. Tabela: PLANO_OBJETIVOS (N:N)
CREATE TABLE IF NOT EXISTS plano_objetivos (
    plano_id BIGINT NOT NULL REFERENCES planos_terapeuticas(id) ON DELETE CASCADE,
    objetivo_id BIGINT NOT NULL REFERENCES objetivos(id) ON DELETE CASCADE,
    jogo_id BIGINT REFERENCES jogos(id) ON DELETE SET NULL,
    PRIMARY KEY (plano_id, objetivo_id)
);

-- 16. Tabela: SESSOES
CREATE TABLE IF NOT EXISTS sessoes (
    id BIGSERIAL PRIMARY KEY,
    paciente_id BIGINT REFERENCES pacientes(id) ON DELETE CASCADE,
    usuario_id BIGINT REFERENCES usuarios(id) ON DELETE SET NULL,
    jogo_id BIGINT NOT NULL REFERENCES jogos(id) ON DELETE RESTRICT,
    nivel_id BIGINT NOT NULL REFERENCES niveis(id) ON DELETE RESTRICT,
    data_hora TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    origem origem_sessao NOT NULL
);

-- 17. Tabela: TENTATIVAS_RESULTADOS (1:1 com SESSOES)
CREATE TABLE IF NOT EXISTS tentativas_resultados (
    id BIGSERIAL PRIMARY KEY,
    sessao_id BIGINT UNIQUE NOT NULL REFERENCES sessoes(id) ON DELETE CASCADE,
    acertos INT NOT NULL DEFAULT 0,
    erros INT NOT NULL DEFAULT 0,
    tempo_segundos INT NOT NULL DEFAULT 0,
    total_tentativas INT NOT NULL DEFAULT 0,
    taxa_acerto_percentual DECIMAL(5,2) NOT NULL DEFAULT 0.00
);

-- =============================================================================
-- Índices para alta performance de consulta no Neon PostgreSQL
-- =============================================================================
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_pacientes_fono ON pacientes(fonoaudiologo_id);
CREATE INDEX IF NOT EXISTS idx_planos_paciente ON planos_terapeuticas(paciente_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_paciente ON sessoes(paciente_id);
CREATE INDEX IF NOT EXISTS idx_sessoes_data ON sessoes(data_hora DESC);
CREATE INDEX IF NOT EXISTS idx_tentativas_sessao ON tentativas_resultados(sessao_id);
