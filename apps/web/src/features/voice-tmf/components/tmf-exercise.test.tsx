import '@testing-library/jest-dom/vitest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { VoiceTmfSessionDetail } from '@fono/shared';
import { TmfConfigStep } from './tmf-config-step';
import { TmfEvaluationSummary } from './tmf-evaluation-summary';
import { VoiceTmfPage } from '../pages/voice-tmf-page';

const mockUseAuth = vi.fn();
const mockUseClinicalContext = vi.fn();
const mockUseActivePrescription = vi.fn();
const mockUseSavePrescription = vi.fn();
const mockUseStartSession = vi.fn();
const mockUseRecordAttempt = vi.fn();
const mockUseFinishSession = vi.fn();

vi.mock('@/features/auth/hooks/use-auth', () => ({
  useAuth: () => mockUseAuth(),
}));

vi.mock('@/features/patients/context/clinical-context', () => ({
  useClinicalContext: () => mockUseClinicalContext(),
  useOptionalClinicalContext: () => mockUseClinicalContext(),
}));

vi.mock('@/features/patients/hooks/use-patients', () => ({
  usePatients: () => ({ data: { items: [] }, isLoading: false, isError: false }),
}));

vi.mock('@/features/patients/components/active-patient-banner', () => ({
  ActivePatientBanner: () => null,
}));

vi.mock('@/features/games/components/games-app-shell', () => ({
  GamesAppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('../hooks/use-voice-tmf', () => ({
  useActiveVoiceTmfPrescription: () => mockUseActivePrescription(),
  useSaveVoiceTmfPrescription: () => mockUseSavePrescription(),
  useStartVoiceTmfSession: () => mockUseStartSession(),
  useRecordVoiceTmfAttempt: () => mockUseRecordAttempt(),
  useFinishVoiceTmfSession: () => mockUseFinishSession(),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Tempo Máximo de Fonação (TMF)', () => {
  it('TmfConfigStep permite escolher fonema personalizado, valida max >= min e dispara prescrição/início', () => {
    const onStartNow = vi.fn();
    const onPrescribe = vi.fn();

    render(
      <TmfConfigStep
        selectedPatientName="Lucas Silva"
        isStarting={false}
        isSavingPrescription={false}
        onStartNow={onStartNow}
        onPrescribe={onPrescribe}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Outro' }));
    fireEvent.change(screen.getByLabelText(/Letra ou fonema personalizado/i), {
      target: { value: 'f' },
    });
    fireEvent.change(screen.getByLabelText(/Tempo mínimo \(s\)/i), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText(/Tempo máximo \(s\)/i), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: /Iniciar teste agora/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/maior ou igual/i);
    expect(onStartNow).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Tempo máximo \(s\)/i), { target: { value: '25' } });
    fireEvent.change(screen.getByLabelText(/Repetições/i), { target: { value: '4' } });
    fireEvent.change(screen.getByLabelText(/Intervalo entre testes/i), { target: { value: '6' } });

    fireEvent.click(screen.getByRole('button', { name: /Prescrever para o paciente/i }));
    expect(onPrescribe).toHaveBeenCalledWith({
      targetPhoneme: 'F',
      repetitions: 4,
      minDurationSeconds: 20,
      maxDurationSeconds: 25,
      intervalSeconds: 6,
    });
  });

  it('TmfEvaluationSummary destaca tempo mínimo/máximo e identifica tentativas a menos, dentro e a mais', () => {
    const summary: VoiceTmfSessionDetail = {
      id: '11111111-1111-4111-8111-111111111111',
      prescriptionId: null,
      patientId: '22222222-2222-4222-8222-222222222222',
      patientName: 'Lucas Silva',
      origin: 'CLINICA_PRESENCIAL',
      status: 'COMPLETED',
      targetPhoneme: 'A',
      repetitions: 3,
      minDurationSeconds: 8,
      maxDurationSeconds: 15,
      intervalSeconds: 5,
      startedAt: '2026-12-27T12:00:00.000Z',
      endedAt: '2026-12-27T12:02:00.000Z',
      averageDurationMs: 12000,
      minRecordedMs: 6500,
      maxRecordedMs: 17500,
      belowMinCount: 1,
      withinRangeCount: 1,
      aboveMaxCount: 1,
      attemptsCount: 3,
      attempts: [
        {
          id: '33333333-3333-4333-8333-333333333331',
          sessionId: '11111111-1111-4111-8111-111111111111',
          attemptNumber: 1,
          durationMs: 6500,
          evaluationStatus: 'BELOW_MIN',
          hasAudio: true,
          audioMimeType: 'audio/webm',
          audioSizeBytes: 1200,
          createdAt: '2026-12-27T12:00:20.000Z',
        },
        {
          id: '33333333-3333-4333-8333-333333333332',
          sessionId: '11111111-1111-4111-8111-111111111111',
          attemptNumber: 2,
          durationMs: 12000,
          evaluationStatus: 'WITHIN_RANGE',
          hasAudio: true,
          audioMimeType: 'audio/webm',
          audioSizeBytes: 2200,
          createdAt: '2026-12-27T12:00:50.000Z',
        },
        {
          id: '33333333-3333-4333-8333-333333333333',
          sessionId: '11111111-1111-4111-8111-111111111111',
          attemptNumber: 3,
          durationMs: 17500,
          evaluationStatus: 'ABOVE_MAX',
          hasAudio: false,
          audioMimeType: null,
          audioSizeBytes: 0,
          createdAt: '2026-12-27T12:01:20.000Z',
        },
      ],
    };

    render(<TmfEvaluationSummary summary={summary} canReconfigure />);

    expect(screen.getByText('8s')).toBeInTheDocument();
    expect(screen.getByText('15s')).toBeInTheDocument();
    expect(screen.getByText('Abaixo do mínimo')).toBeInTheDocument();
    expect(screen.getByText('Dentro do esperado')).toBeInTheDocument();
    expect(screen.getByText('Acima do máximo')).toBeInTheDocument();
    expect(screen.getByText(/-1,5 s do mínimo/i)).toBeInTheDocument();
    expect(screen.getByText(/\+2,5 s do máximo/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Ouvir gravação/i })).toHaveLength(2);
  });

  it('VoiceTmfPage restringe PACIENTE exclusivamente à tela prescrita (sem exibir configuração do terapeuta)', () => {
    mockUseAuth.mockReturnValue({
      session: { user: { id: 'p-1', name: 'Lucas', role: 'PACIENTE' } },
    });
    mockUseClinicalContext.mockReturnValue({ selectedPatient: null });
    mockUseActivePrescription.mockReturnValue({
      isLoading: false,
      data: {
        prescription: {
          id: '55555555-5555-4555-8555-555555555555',
          patientId: '22222222-2222-4222-8222-222222222222',
          professionalId: '44444444-4444-4444-8444-444444444444',
          targetPhoneme: 'S',
          repetitions: 3,
          minDurationSeconds: 10,
          maxDurationSeconds: 20,
          intervalSeconds: 5,
          isActive: true,
          createdAt: '2026-12-27T12:00:00.000Z',
          updatedAt: '2026-12-27T12:00:00.000Z',
        },
      },
    });
    mockUseSavePrescription.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });
    mockUseStartSession.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });
    mockUseRecordAttempt.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });
    mockUseFinishSession.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });

    render(
      <MemoryRouter>
        <VoiceTmfPage />
      </MemoryRouter>,
    );

    expect(screen.queryByText(/Configuração do Terapeuta/i)).not.toBeInTheDocument();
    expect(screen.getByText('Exercício Prescrito • Área da Voz')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Começar exercício/i })).toBeInTheDocument();
  });
});
