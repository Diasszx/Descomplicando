import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Providers } from './providers';
import { ErrorBoundary } from './error-boundary';
import { StagingBanner } from '@/components/ui/staging-banner';
import { DashboardView } from '@/features/dashboard/components/dashboard-view';
import {
  PendingSessionRoute,
  PublicOnlyRoute,
  RoleRouteGuard,
  RootRedirect,
} from '@/features/auth/components/route-guards';
import { LoginPage } from '@/features/auth/pages/login-page';
import { RegisterPage } from '@/features/auth/pages/register-page';
import { ForgotPasswordPage } from '@/features/auth/pages/forgot-password-page';
import { VerifyEmailPage } from '@/features/auth/pages/verify-email-page';
import { ForcePasswordChangePage } from '@/features/auth/pages/force-password-change-page';
import { MfaSetupPage } from '@/features/auth/pages/mfa-setup-page';
import { MfaVerifyPage } from '@/features/auth/pages/mfa-verify-page';
import {
  AdminHomePage,
  PacienteHomePage,
  ProfissionalHomePage,
} from '@/features/auth/pages/role-home-pages';
import { GamesCatalogPage } from '@/features/games/pages/games-catalog-page';
import { GamePlayPage } from '@/features/games/pages/game-play-page';
import { GameHistoryPage } from '@/features/games/pages/game-history-page';
import { PatientsPage } from '@/features/patients/pages/patients-page';
import { VoiceTmfPage } from '@/features/voice-tmf/pages/voice-tmf-page';
import { CalendarPage } from '@/features/calendar/pages/calendar-page';
import { ActivateAccountPage } from '@/features/auth/pages/activate-account-page';
import { ConnectAiConsentPage } from '@/features/ai-connections/pages/connect-ai-consent-page';
import { AiConnectionsPage } from '@/features/ai-connections/pages/ai-connections-page';

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Providers>
          <StagingBanner />
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/cadastro"
              element={
                <PublicOnlyRoute>
                  <RegisterPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/recuperar-senha"
              element={
                <PublicOnlyRoute>
                  <ForgotPasswordPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/verificar-email"
              element={
                <PendingSessionRoute requiredStep="VERIFY_EMAIL">
                  <VerifyEmailPage />
                </PendingSessionRoute>
              }
            />
            <Route
              path="/primeiro-acesso/nova-senha"
              element={
                <PendingSessionRoute requiredStep="CHANGE_PASSWORD">
                  <ForcePasswordChangePage />
                </PendingSessionRoute>
              }
            />
            <Route
              path="/mfa/configurar"
              element={
                <PendingSessionRoute requiredStep="MFA_SETUP" allowOptionalMfaSetup>
                  <MfaSetupPage />
                </PendingSessionRoute>
              }
            />
            <Route
              path="/mfa/verificar"
              element={
                <PendingSessionRoute requiredStep="MFA_VERIFY">
                  <MfaVerifyPage />
                </PendingSessionRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <RoleRouteGuard allowedRoles={['ADMIN']}>
                  <AdminHomePage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/profissional"
              element={
                <RoleRouteGuard allowedRoles={['PROFISSIONAL']}>
                  <ProfissionalHomePage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/pacientes"
              element={
                <RoleRouteGuard allowedRoles={['PROFISSIONAL', 'AUTONOMO']}>
                  <PatientsPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/paciente"
              element={
                <RoleRouteGuard allowedRoles={['PACIENTE']}>
                  <PacienteHomePage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/dashboard"
              element={
                <RoleRouteGuard allowedRoles={['AUTONOMO']}>
                  <DashboardView />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/jogos"
              element={
                <RoleRouteGuard allowedRoles={['ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <GamesCatalogPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/jogos/historico"
              element={
                <RoleRouteGuard allowedRoles={['ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <GameHistoryPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/jogos/:slug"
              element={
                <RoleRouteGuard allowedRoles={['ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <GamePlayPage />
                </RoleRouteGuard>
              }
            />
            <Route path="/ativar-conta" element={<ActivateAccountPage />} />
            <Route
              path="/conectar-ia"
              element={
                <RoleRouteGuard allowedRoles={['PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <ConnectAiConsentPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/configuracoes/conexoes-ia"
              element={
                <RoleRouteGuard allowedRoles={['PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <AiConnectionsPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/calendario"
              element={
                <RoleRouteGuard allowedRoles={['ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <CalendarPage />
                </RoleRouteGuard>
              }
            />
            <Route
              path="/exercicios/tempo-maximo-fonacao"
              element={
                <RoleRouteGuard allowedRoles={['ADMIN', 'PROFISSIONAL', 'PACIENTE', 'AUTONOMO']}>
                  <VoiceTmfPage />
                </RoleRouteGuard>
              }
            />
            <Route path="/" element={<RootRedirect />} />
            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </Providers>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
