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

function GoogleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      aria-hidden="true"
      data-testid="google-icon"
    >
      <path
        fill="hsl(var(--google-blue))"
        d="M23.49 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.82Z"
      />
      <path
        fill="hsl(var(--google-green))"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="hsl(var(--google-yellow))"
        d="M5.27 14.28a7.21 7.21 0 0 1 0-4.56V6.61H1.28a12 12 0 0 0 0 10.78l3.99-3.11Z"
      />
      <path
        fill="hsl(var(--google-red))"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l3.99 3.11C6.22 6.87 8.87 4.76 12 4.76Z"
      />
    </svg>
  );
}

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
    <div className="min-h-screen bg-login-canvas text-foreground flex flex-col font-sans antialiased">
      {/* Parte superior: Ilustração oficial Tera integrada ao fundo contínuo */}
      <header className="relative w-full overflow-hidden">
        <img
          src="/images/login-hero.jpg"
          alt="Ilustração Tera — terapia, vínculo e cuidado"
          draggable={false}
          className="mx-auto block w-full max-w-5xl max-h-[40vh] sm:max-h-[46vh] object-contain select-none login-hero-blend"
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

          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => void handleGoogleSignIn()}
            className="w-full h-11 rounded-xl bg-card/90 text-xs font-semibold shadow-2xs inline-flex items-center justify-center gap-2.5"
          >
            {isGoogleSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Conectando...
              </>
            ) : (
              <>
                <GoogleIcon />
                <span>Continuar com Google</span>
              </>
            )}
          </Button>

          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-border/80" />
            <span className="text-[11px] uppercase tracking-wider text-muted-foreground">ou</span>
            <span className="h-px flex-1 bg-border/80" />
          </div>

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
