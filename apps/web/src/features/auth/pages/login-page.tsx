import * as React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Clock, Loader2 } from 'lucide-react';
import { LoginSchema, type LoginInput } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getDestinationRouteForSession, useAuth } from '../hooks/use-auth';
import { translateFirebaseAuthError } from '../services/firebase-auth.service';

export function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signIn, signInWithGoogle } = useAuth();
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = React.useState(false);

  const reason = searchParams.get('reason');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const isBusy = isSubmitting || isGoogleSubmitting;

  const onSubmit = async (data: LoginInput) => {
    setSubmitError(null);
    try {
      const session = await signIn(data);
      navigate(getDestinationRouteForSession(session), { replace: true });
    } catch (error) {
      setSubmitError(translateFirebaseAuthError(error, 'login'));
    }
  };

  const handleGoogleSignIn = async () => {
    setSubmitError(null);
    setIsGoogleSubmitting(true);
    try {
      const session = await signInWithGoogle();
      if (session) {
        navigate(getDestinationRouteForSession(session), { replace: true });
      }
    } catch (error) {
      setSubmitError(translateFirebaseAuthError(error, 'login'));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans antialiased">
      {/* Parte superior: Ilustração oficial Tera */}
      <header className="relative w-full overflow-hidden bg-background">
        <img
          src="/images/login-hero.jpg"
          alt="Ilustração Tera — terapia, vínculo e cuidado"
          draggable={false}
          className="mx-auto block w-full max-w-4xl max-h-[38vh] sm:max-h-[44vh] object-contain select-none"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-background"
          aria-hidden="true"
        />
      </header>

      {/* Parte inferior: Formulário minimalista */}
      <main className="flex-1 flex flex-col items-center justify-start px-5 pt-4 pb-10 sm:pt-6">
        <div className="w-full max-w-sm space-y-5">
          <h1 className="text-center text-2xl font-bold tracking-tight text-foreground">
            Entrar
          </h1>

          {reason === 'inactivity' && (
            <Alert variant="warning">
              <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <AlertTitle>Sessão encerrada</AlertTitle>
                <AlertDescription>
                  Encerrada após 30 minutos de inatividade. Entre novamente.
                </AlertDescription>
              </div>
            </Alert>
          )}

          {reason === 'revoked' && (
            <Alert variant="warning">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <AlertTitle>Sessão encerrada</AlertTitle>
                <AlertDescription>Faça login novamente para continuar.</AlertDescription>
              </div>
            </Alert>
          )}

          {reason === 'inactive' && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <AlertTitle>Conta inativa</AlertTitle>
                <AlertDescription>Entre em contato com o suporte.</AlertDescription>
              </div>
            </Alert>
          )}

          {submitError && (
            <Alert variant="destructive">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-xs font-medium text-muted-foreground">
                E-mail
              </Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
                className="h-11 rounded-xl bg-card border-border/80"
                {...register('email')}
              />
              {errors.email && (
                <p id="login-email-error" className="text-xs font-medium text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="login-password"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Senha
                </Label>
                <Link
                  to="/recuperar-senha"
                  className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                >
                  Esqueci a senha
                </Link>
              </div>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                disabled={isSubmitting}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                className="h-11 rounded-xl bg-card border-border/80"
                {...register('password')}
              />
              {errors.password && (
                <p id="login-password-error" className="text-xs font-medium text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isBusy}
              className="w-full h-11 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground font-semibold shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                  Entrando...
                </>
              ) : (
                'Entrar'
              )}
            </Button>
          </form>

          <div className="relative" aria-hidden="true">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/80" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-background px-2.5 text-muted-foreground">ou</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => void handleGoogleSignIn()}
            className="w-full h-10 rounded-xl bg-card/80 text-xs font-medium"
          >
            {isGoogleSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                Conectando...
              </>
            ) : (
              'Continuar com Google'
            )}
          </Button>

          <footer className="pt-1 text-center text-xs text-muted-foreground">
            <Link
              to="/cadastro"
              className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
            >
              Criar conta
            </Link>
          </footer>
        </div>
      </main>
    </div>
  );
}
