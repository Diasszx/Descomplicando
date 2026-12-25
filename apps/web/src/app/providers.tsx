import { type ReactNode, useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/features/auth/hooks/use-auth';
import { ClinicalContextProvider } from '@/features/patients/context/clinical-context';
import { initializeThemeMode } from '@/components/layout/use-theme-mode';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  useEffect(() => {
    initializeThemeMode();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ClinicalContextProvider>
          {children}
          <Toaster
            position="top-right"
            duration={3500}
            closeButton
            toastOptions={{
              classNames: {
                toast:
                  'rounded-2xl border border-border bg-card text-card-foreground shadow-lg font-sans text-xs font-medium px-4 py-3.5',
                title: 'font-bold text-foreground text-xs',
                description: 'text-muted-foreground text-xs',
                success: 'border-primary/40 bg-card text-foreground',
                info: 'border-primary/30 bg-card text-foreground',
                warning: 'border-brand-amber/50 bg-card text-foreground',
                error: 'border-destructive/50 bg-card text-destructive',
                closeButton:
                  'bg-background border-border text-muted-foreground hover:text-foreground',
              },
            }}
          />
        </ClinicalContextProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
