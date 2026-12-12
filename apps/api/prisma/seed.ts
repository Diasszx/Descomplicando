import { PrismaClient } from '@prisma/client';
import { GameLevelConfigSchema, type SoundImageLevelConfig } from '@fono/shared';

const prisma = new PrismaClient();

const LEVEL_1_CONFIG: SoundImageLevelConfig = {
  mechanicType: 'ASSOCIACAO',
  rounds: [
    {
      stimulusId: 'bola',
      stimulusLabel: 'Bola',
      audioPath: 'associacao-som-imagem/nivel-1/audio/bola.mp3',
      correctOptionId: 'opt-bola',
      options: [
        {
          optionId: 'opt-bola',
          label: 'Bola',
          imagePath: 'associacao-som-imagem/nivel-1/img/bola.png',
          imageAlt: 'Ilustração de uma bola colorida',
        },
        {
          optionId: 'opt-casa',
          label: 'Casa',
          imagePath: 'associacao-som-imagem/nivel-1/img/casa.png',
          imageAlt: 'Ilustração de uma casa com telhado',
        },
      ],
    },
    {
      stimulusId: 'gato',
      stimulusLabel: 'Gato',
      audioPath: 'associacao-som-imagem/nivel-1/audio/gato.mp3',
      correctOptionId: 'opt-gato',
      options: [
        {
          optionId: 'opt-gato',
          label: 'Gato',
          imagePath: 'associacao-som-imagem/nivel-1/img/gato.png',
          imageAlt: 'Ilustração de um gato laranja',
        },
        {
          optionId: 'opt-pato',
          label: 'Pato',
          imagePath: 'associacao-som-imagem/nivel-1/img/pato.png',
          imageAlt: 'Ilustração de um pato amarelo',
        },
      ],
    },
    {
      stimulusId: 'sol',
      stimulusLabel: 'Sol',
      audioPath: 'associacao-som-imagem/nivel-1/audio/sol.mp3',
      correctOptionId: 'opt-sol',
      options: [
        {
          optionId: 'opt-sol',
          label: 'Sol',
          imagePath: 'associacao-som-imagem/nivel-1/img/sol.png',
          imageAlt: 'Ilustração de um sol sorrindo',
        },
        {
          optionId: 'opt-lua',
          label: 'Lua',
          imagePath: 'associacao-som-imagem/nivel-1/img/lua.png',
          imageAlt: 'Ilustração de uma lua crescente',
        },
      ],
    },
    {
      stimulusId: 'flor',
      stimulusLabel: 'Flor',
      audioPath: 'associacao-som-imagem/nivel-1/audio/flor.mp3',
      correctOptionId: 'opt-flor',
      options: [
        {
          optionId: 'opt-flor',
          label: 'Flor',
          imagePath: 'associacao-som-imagem/nivel-1/img/flor.png',
          imageAlt: 'Ilustração de uma flor com pétalas',
        },
        {
          optionId: 'opt-arvore',
          label: 'Árvore',
          imagePath: 'associacao-som-imagem/nivel-1/img/arvore.png',
          imageAlt: 'Ilustração de uma árvore verde',
        },
      ],
    },
    {
      stimulusId: 'peixe',
      stimulusLabel: 'Peixe',
      audioPath: 'associacao-som-imagem/nivel-1/audio/peixe.mp3',
      correctOptionId: 'opt-peixe',
      options: [
        {
          optionId: 'opt-peixe',
          label: 'Peixe',
          imagePath: 'associacao-som-imagem/nivel-1/img/peixe.png',
          imageAlt: 'Ilustração de um peixe azul',
        },
        {
          optionId: 'opt-barco',
          label: 'Barco',
          imagePath: 'associacao-som-imagem/nivel-1/img/barco.png',
          imageAlt: 'Ilustração de um barco a vela',
        },
      ],
    },
  ],
};

const LEVEL_2_CONFIG: SoundImageLevelConfig = {
  mechanicType: 'ASSOCIACAO',
  rounds: [
    {
      stimulusId: 'pato',
      stimulusLabel: 'Pato',
      audioPath: 'associacao-som-imagem/nivel-2/audio/pato.mp3',
      correctOptionId: 'opt-pato',
      options: [
        { optionId: 'opt-pato', label: 'Pato', imagePath: 'associacao-som-imagem/nivel-2/img/pato.png', imageAlt: 'Ilustração de um pato' },
        { optionId: 'opt-gato', label: 'Gato', imagePath: 'associacao-som-imagem/nivel-2/img/gato.png', imageAlt: 'Ilustração de um gato' },
        { optionId: 'opt-rato', label: 'Rato', imagePath: 'associacao-som-imagem/nivel-2/img/rato.png', imageAlt: 'Ilustração de um rato' },
      ],
    },
    {
      stimulusId: 'faca',
      stimulusLabel: 'Faca',
      audioPath: 'associacao-som-imagem/nivel-2/audio/faca.mp3',
      correctOptionId: 'opt-faca',
      options: [
        { optionId: 'opt-faca', label: 'Faca', imagePath: 'associacao-som-imagem/nivel-2/img/faca.png', imageAlt: 'Ilustração de uma faca de mesa' },
        { optionId: 'opt-vaca', label: 'Vaca', imagePath: 'associacao-som-imagem/nivel-2/img/vaca.png', imageAlt: 'Ilustração de uma vaca' },
        { optionId: 'opt-maca', label: 'Maçã', imagePath: 'associacao-som-imagem/nivel-2/img/maca.png', imageAlt: 'Ilustração de uma maçã' },
      ],
    },
    {
      stimulusId: 'pente',
      stimulusLabel: 'Pente',
      audioPath: 'associacao-som-imagem/nivel-2/audio/pente.mp3',
      correctOptionId: 'opt-pente',
      options: [
        { optionId: 'opt-pente', label: 'Pente', imagePath: 'associacao-som-imagem/nivel-2/img/pente.png', imageAlt: 'Ilustração de um pente' },
        { optionId: 'opt-dente', label: 'Dente', imagePath: 'associacao-som-imagem/nivel-2/img/dente.png', imageAlt: 'Ilustração de um dente' },
        { optionId: 'opt-ponte', label: 'Ponte', imagePath: 'associacao-som-imagem/nivel-2/img/ponte.png', imageAlt: 'Ilustração de uma ponte' },
      ],
    },
    {
      stimulusId: 'mala',
      stimulusLabel: 'Mala',
      audioPath: 'associacao-som-imagem/nivel-2/audio/mala.mp3',
      correctOptionId: 'opt-mala',
      options: [
        { optionId: 'opt-mala', label: 'Mala', imagePath: 'associacao-som-imagem/nivel-2/img/mala.png', imageAlt: 'Ilustração de uma mala' },
        { optionId: 'opt-bala', label: 'Bala', imagePath: 'associacao-som-imagem/nivel-2/img/bala.png', imageAlt: 'Ilustração de uma bala doce' },
        { optionId: 'opt-sala', label: 'Sala', imagePath: 'associacao-som-imagem/nivel-2/img/sala.png', imageAlt: 'Ilustração de uma sala' },
      ],
    },
    {
      stimulusId: 'vela',
      stimulusLabel: 'Vela',
      audioPath: 'associacao-som-imagem/nivel-2/audio/vela.mp3',
      correctOptionId: 'opt-vela',
      options: [
        { optionId: 'opt-vela', label: 'Vela', imagePath: 'associacao-som-imagem/nivel-2/img/vela.png', imageAlt: 'Ilustração de uma vela acesa' },
        { optionId: 'opt-tela', label: 'Tela', imagePath: 'associacao-som-imagem/nivel-2/img/tela.png', imageAlt: 'Ilustração de uma tela de pintura' },
        { optionId: 'opt-sela', label: 'Sela', imagePath: 'associacao-som-imagem/nivel-2/img/sela.png', imageAlt: 'Ilustração de uma sela' },
      ],
    },
  ],
};

const LEVEL_3_CONFIG: SoundImageLevelConfig = {
  mechanicType: 'ASSOCIACAO',
  rounds: [
    {
      stimulusId: 'pato-minimal',
      stimulusLabel: 'Pato',
      audioPath: 'associacao-som-imagem/nivel-3/audio/pato.mp3',
      correctOptionId: 'opt-pato',
      options: [
        { optionId: 'opt-pato', label: 'Pato', imagePath: 'associacao-som-imagem/nivel-3/img/pato.png', imageAlt: 'Ilustração de um pato' },
        { optionId: 'opt-bato', label: 'Bota', imagePath: 'associacao-som-imagem/nivel-3/img/bota.png', imageAlt: 'Ilustração de uma bota' },
        { optionId: 'opt-gato', label: 'Gato', imagePath: 'associacao-som-imagem/nivel-3/img/gato.png', imageAlt: 'Ilustração de um gato' },
        { optionId: 'opt-prato', label: 'Prato', imagePath: 'associacao-som-imagem/nivel-3/img/prato.png', imageAlt: 'Ilustração de um prato' },
      ],
    },
    {
      stimulusId: 'cola-minimal',
      stimulusLabel: 'Cola',
      audioPath: 'associacao-som-imagem/nivel-3/audio/cola.mp3',
      correctOptionId: 'opt-cola',
      options: [
        { optionId: 'opt-cola', label: 'Cola', imagePath: 'associacao-som-imagem/nivel-3/img/cola.png', imageAlt: 'Ilustração de um tubo de cola' },
        { optionId: 'opt-bola', label: 'Bola', imagePath: 'associacao-som-imagem/nivel-3/img/bola.png', imageAlt: 'Ilustração de uma bola' },
        { optionId: 'opt-mola', label: 'Mola', imagePath: 'associacao-som-imagem/nivel-3/img/mola.png', imageAlt: 'Ilustração de uma mola' },
        { optionId: 'opt-gola', label: 'Gola', imagePath: 'associacao-som-imagem/nivel-3/img/gola.png', imageAlt: 'Ilustração de uma gola de camisa' },
      ],
    },
    {
      stimulusId: 'fogo-minimal',
      stimulusLabel: 'Fogo',
      audioPath: 'associacao-som-imagem/nivel-3/audio/fogo.mp3',
      correctOptionId: 'opt-fogo',
      options: [
        { optionId: 'opt-fogo', label: 'Fogo', imagePath: 'associacao-som-imagem/nivel-3/img/fogo.png', imageAlt: 'Ilustração de fogo' },
        { optionId: 'opt-jogo', label: 'Jogo', imagePath: 'associacao-som-imagem/nivel-3/img/jogo.png', imageAlt: 'Ilustração de um tabuleiro de jogo' },
        { optionId: 'opt-ovo', label: 'Ovo', imagePath: 'associacao-som-imagem/nivel-3/img/ovo.png', imageAlt: 'Ilustração de um ovo' },
        { optionId: 'opt-lobo', label: 'Lobo', imagePath: 'associacao-som-imagem/nivel-3/img/lobo.png', imageAlt: 'Ilustração de um lobo' },
      ],
    },
    {
      stimulusId: 'tatu-minimal',
      stimulusLabel: 'Tatu',
      audioPath: 'associacao-som-imagem/nivel-3/audio/tatu.mp3',
      correctOptionId: 'opt-tatu',
      options: [
        { optionId: 'opt-tatu', label: 'Tatu', imagePath: 'associacao-som-imagem/nivel-3/img/tatu.png', imageAlt: 'Ilustração de um tatu' },
        { optionId: 'opt-dado', label: 'Dado', imagePath: 'associacao-som-imagem/nivel-3/img/dado.png', imageAlt: 'Ilustração de um dado' },
        { optionId: 'opt-gato', label: 'Gato', imagePath: 'associacao-som-imagem/nivel-3/img/gato.png', imageAlt: 'Ilustração de um gato' },
        { optionId: 'opt-pato', label: 'Pato', imagePath: 'associacao-som-imagem/nivel-3/img/pato.png', imageAlt: 'Ilustração de um pato' },
      ],
    },
    {
      stimulusId: 'sino-minimal',
      stimulusLabel: 'Sino',
      audioPath: 'associacao-som-imagem/nivel-3/audio/sino.mp3',
      correctOptionId: 'opt-sino',
      options: [
        { optionId: 'opt-sino', label: 'Sino', imagePath: 'associacao-som-imagem/nivel-3/img/sino.png', imageAlt: 'Ilustração de um sino dourado' },
        { optionId: 'opt-pino', label: 'Pino', imagePath: 'associacao-som-imagem/nivel-3/img/pino.png', imageAlt: 'Ilustração de um pino de boliche' },
        { optionId: 'opt-fino', label: 'Violino', imagePath: 'associacao-som-imagem/nivel-3/img/violino.png', imageAlt: 'Ilustração de um violino' },
        { optionId: 'opt-lixo', label: 'Lixeira', imagePath: 'associacao-som-imagem/nivel-3/img/lixeira.png', imageAlt: 'Ilustração de uma lixeira' },
      ],
    },
  ],
};

async function main() {
  // Valida todos os níveis via Zod antes de gravar no banco
  const validatedLevels = [
    { levelNumber: 1, title: 'Nível 1 — Fácil', difficultyLabel: '2 opções', config: GameLevelConfigSchema.parse(LEVEL_1_CONFIG) },
    { levelNumber: 2, title: 'Nível 2 — Médio', difficultyLabel: '3 opções', config: GameLevelConfigSchema.parse(LEVEL_2_CONFIG) },
    { levelNumber: 3, title: 'Nível 3 — Desafio', difficultyLabel: '4 opções', config: GameLevelConfigSchema.parse(LEVEL_3_CONFIG) },
  ];

  const area = await prisma.therapeuticArea.upsert({
    where: { name: 'Audição e Linguagem' },
    update: {},
    create: { name: 'Audição e Linguagem' },
  });

  const skill = await prisma.skill.upsert({
    where: { areaId_name: { areaId: area.id, name: 'Discriminação Auditiva' } },
    update: {},
    create: { areaId: area.id, name: 'Discriminação Auditiva' },
  });

  let objective = await prisma.therapeuticObjective.findFirst({
    where: {
      skillId: skill.id,
      description: 'Associar estímulos sonoros pré-gravados às respectivas representações visuais.',
    },
  });

  if (!objective) {
    objective = await prisma.therapeuticObjective.create({
      data: {
        skillId: skill.id,
        description: 'Associar estímulos sonoros pré-gravados às respectivas representações visuais.',
      },
    });
  }

  let exercise = await prisma.exercise.findFirst({
    where: { objectiveId: objective.id, name: 'Associação Som-Imagem em Pares Mínimos' },
  });

  if (!exercise) {
    exercise = await prisma.exercise.create({
      data: {
        objectiveId: objective.id,
        name: 'Associação Som-Imagem em Pares Mínimos',
        description: 'Ouvir o estímulo sonoro e selecionar a figura correspondente entre distratores visuais e fonéticos.',
      },
    });
  }

  const pilotGame = await prisma.game.upsert({
    where: { slug: 'associacao-som-imagem' },
    update: {
      name: 'Associação Som-Imagem',
      description: 'Ouça o som com atenção e escolha a imagem correspondente em níveis progressivos.',
      categoryLabel: 'Discriminação Auditiva',
      theme: 'EMERALD',
      coverImagePath: 'associacao-som-imagem/cover.png',
      mechanicType: 'ASSOCIACAO',
      runtimeType: 'INTERNAL',
      isActive: true,
      deletedAt: null,
    },
    create: {
      slug: 'associacao-som-imagem',
      name: 'Associação Som-Imagem',
      description: 'Ouça o som com atenção e escolha a imagem correspondente em níveis progressivos.',
      categoryLabel: 'Discriminação Auditiva',
      theme: 'EMERALD',
      coverImagePath: 'associacao-som-imagem/cover.png',
      mechanicType: 'ASSOCIACAO',
      runtimeType: 'INTERNAL',
      isActive: true,
    },
  });

  await prisma.gameExercise.upsert({
    where: { gameId_exerciseId: { gameId: pilotGame.id, exerciseId: exercise.id } },
    update: {},
    create: { gameId: pilotGame.id, exerciseId: exercise.id },
  });

  for (const level of validatedLevels) {
    await prisma.gameLevel.upsert({
      where: { gameId_levelNumber: { gameId: pilotGame.id, levelNumber: level.levelNumber } },
      update: {
        title: level.title,
        difficultyLabel: level.difficultyLabel,
        config: level.config,
        isActive: true,
      },
      create: {
        gameId: pilotGame.id,
        levelNumber: level.levelNumber,
        title: level.title,
        difficultyLabel: level.difficultyLabel,
        config: level.config,
        isActive: true,
      },
    });
  }

  // Vincula profissional e paciente seed de demonstração se já existirem ou cria usuários demo locais
  const proUser = await prisma.user.upsert({
    where: { email: 'fono.demo@fonogames.local' },
    update: {},
    create: {
      email: 'fono.demo@fonogames.local',
      name: 'Dra. Marina Fono',
      role: 'PROFISSIONAL',
      emailVerified: true,
    },
  });

  const professional = await prisma.professional.upsert({
    where: { userId: proUser.id },
    update: {},
    create: {
      userId: proUser.id,
      professionalRegistration: 'CRFa 2-12345',
    },
  });

  const patientUser = await prisma.user.upsert({
    where: { email: 'paciente.demo@fonogames.local' },
    update: {},
    create: {
      email: 'paciente.demo@fonogames.local',
      name: 'Lucas Demo',
      role: 'PACIENTE',
      emailVerified: true,
    },
  });

  const patient = await prisma.patient.upsert({
    where: { userId: patientUser.id },
    update: { professionalId: professional.id, deletedAt: null },
    create: {
      userId: patientUser.id,
      professionalId: professional.id,
      name: 'Lucas Demo',
      birthDate: new Date('2019-05-15'),
      ageGroup: 'Infantil I',
    },
  });

  let activePlan = await prisma.therapeuticPlan.findFirst({
    where: { patientId: patient.id, status: 'ACTIVE', deletedAt: null },
  });

  if (!activePlan) {
    activePlan = await prisma.therapeuticPlan.create({
      data: {
        patientId: patient.id,
        professionalId: professional.id,
        startDate: new Date(),
        status: 'ACTIVE',
      },
    });
  }

  await prisma.therapeuticPlanGame.upsert({
    where: { planId_gameId: { planId: activePlan.id, gameId: pilotGame.id } },
    update: {},
    create: { planId: activePlan.id, gameId: pilotGame.id },
  });

  console.info('Seed da FonoGames (003-pilot-game-engine) concluído com sucesso.');
}

main()
  .catch((error: unknown) => {
    console.error('Erro ao executar seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
