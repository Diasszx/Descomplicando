import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, KeyRound, XCircle } from 'lucide-react';
import {
  AcceptPatientInviteResponseSchema,
  PasswordSchema,
  ValidatePatientInviteResponseSchema,
  type ValidatePatientInviteResponse,
} from '@fono/shared';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

const ActivateFormSchema = z
  .object({
    password: PasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não conferem.',
  });

type ActivateFormValues = z.infer<typeof ActivateFormSchema>;

export const ActivateAccountPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'invalid' | 'done'>('loading');
  const [validation, setValidation] = React.useState<ValidatePatientInviteResponse | null>(null);
  const [activatedEmail, setActivatedEmail] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ActivateFormValues>({
    resolver: zodResolver(ActivateFormSchema),
  });

  React.useEffect(() => {
    if (!token) {
      setStatus('invalid');
      return;
    }
    let cancelled = false;
    apiClient
      .get<unknown>('/patient-invites/validate', { params: { token } })
      .then((res) => {
        if (cancelled) return;
        const parsed = ValidatePatientInviteResponseSchema.parse(res.data);
        setValidation(parsed);
        setStatus(parsed.valid ? 'ready' : 'invalid');
      })
      .catch(() => {
        if (!cancelled) setStatus('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const onSubmit = async (values: ActivateFormValues) => {
    try {
      const res = await apiClient.post<unknown>('/patient-invites/accept', {
        token,
        password: values.password,
      });
      const parsed = AcceptPatientInviteResponseSchema.parse(res.data);
      setActivatedEmail(parsed.email);
      setStatus('done');
      toast.success('Conta ativada com sucesso! Você já pode fazer login.');
    } catch {
      toast.error('Convite expirado ou inválido. Solicite um novo convite ao profissional.');
      setStatus('invalid');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full shadow-lg">
        {status === 'loading' && (
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        )}

        {status === 'invalid' && (
          <CardHeader className="text-center space-y-2">
            <XCircle className="h-10 w-10 text-destructive mx-auto" />
            <CardTitle>Convite expirado ou inválido</CardTitle>
            <CardDescription>
              Este link não é mais válido (pode ter expirado ou sido substituído por um novo). Peça
              ao seu fonoaudiólogo para reenviar o convite.
            </CardDescription>
            <div className="pt-3">
              <Link to="/login">
                <Button type="button" variant="outline">
                  Ir para o login
                </Button>
              </Link>
            </div>
          </CardHeader>
        )}

        {status === 'ready' && validation?.valid && (
          <>
            <CardHeader className="space-y-1">
              <div className="flex items-center gap-2 text-primary">
                <KeyRound className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase">Ativação de Conta</span>
              </div>
              <CardTitle>Bem-vindo ao FonoGames!</CardTitle>
              <CardDescription>
                <strong>{validation.professionalName}</strong> convidou{' '}
                <strong>{validation.patientFirstName}</strong>. Crie sua senha abaixo para ativar o
                acesso.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="password">Nova senha</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    {...register('password')}
                  />
                  {errors.password && (
                    <p className="text-xs text-destructive">{errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirmar senha</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
                  )}
                </div>

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                  {isSubmitting ? 'Ativando...' : 'Criar senha e ativar conta'}
                </Button>
              </form>
            </CardContent>
          </>
        )}

        {status === 'done' && (
          <CardHeader className="text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <CardTitle>Conta ativada!</CardTitle>
            <CardDescription>
              A conta <strong>{activatedEmail}</strong> está pronta. Você já pode entrar no site ou
              no aplicativo FonoGames usando a senha que acabou de criar.
            </CardDescription>
            <div className="pt-3">
              <Link to="/login" className="block">
                <Button type="button" className="w-full">
                  Entrar no FonoGames
                </Button>
              </Link>
            </div>
          </CardHeader>
        )}
      </Card>
    </div>
  );
};
