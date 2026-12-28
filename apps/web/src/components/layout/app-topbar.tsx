import * as React from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  CreditCard,
  LogOut,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UserPen,
  X,
} from 'lucide-react';
import { ROLE_HOME_ROUTES, type UserRole } from '@fono/shared';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { useUserProfile } from '@/features/auth/hooks/use-user-profile';
import { useOptionalClinicalContext } from '@/features/patients/context/clinical-context';
import { cn } from '@/lib/utils';
import { ProfileEditModal } from './profile-edit-modal';
import { PlanModal } from './plan-modal';
import { TeraLogo } from './tera-logo';
import { useThemeMode } from './use-theme-mode';

const ROLE_DISPLAY_NAMES: Record<UserRole, string> = {
  ADMIN: 'Gestor do Sistema',
  PROFISSIONAL: 'Fonoaudiólogo',
  PACIENTE: 'Paciente',
  AUTONOMO: 'Usuário Autônomo',
};

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return (parts[0] ?? 'U').slice(0, 2).toUpperCase();
  const first = parts[0]?.[0] ?? '';
  const last = parts[parts.length - 1]?.[0] ?? '';
  return `${first}${last}`.toUpperCase();
}

function getFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] || 'Usuário';
}

export interface AppTopbarProps {
  homeTo?: string | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
  onOpenMobileMenu?: (() => void) | undefined;
  rightSlot?: React.ReactNode | undefined;
  searchValue?: string | undefined;
  onSearchChange?: ((value: string) => void) | undefined;
  searchPlaceholder?: string | undefined;
  showSearch?: boolean | undefined;
}

export const AppTopbar: React.FC<AppTopbarProps> = ({
  homeTo,
  title,
  subtitle,
  onOpenMobileMenu,
  rightSlot,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Buscar...',
  showSearch = true,
}) => {
  const { session, firebaseUser, logout } = useAuth();
  const clinicalContext = useOptionalClinicalContext();
  const selectedPatient = clinicalContext?.selectedPatient ?? null;
  const user = session?.user;
  const { isDark, toggleTheme } = useThemeMode();

  const { displayName, photoUrl, phone, registration, saveProfile } = useUserProfile(
    user?.id,
    user?.name,
    firebaseUser?.photoURL ?? null,
  );

  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = React.useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = React.useState(false);
  const [isLoggingOut, setIsLoggingOut] = React.useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = React.useState(false);
  const [internalSearch, setInternalSearch] = React.useState('');
  const menuContainerRef = React.useRef<HTMLDivElement | null>(null);
  const mobileSearchInputRef = React.useRef<HTMLInputElement | null>(null);

  const currentSearch = searchValue !== undefined ? searchValue : internalSearch;

  const updateSearch = (nextValue: string) => {
    if (searchValue === undefined) {
      setInternalSearch(nextValue);
    }
    onSearchChange?.(nextValue);
  };

  React.useEffect(() => {
    if (isMobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [isMobileSearchOpen]);

  const resolvedHomeTo = homeTo ?? (user ? ROLE_HOME_ROUTES[user.role] : '/');
  const firstName = getFirstName(displayName);
  const initials = getInitials(displayName);

  React.useEffect(() => {
    if (!isMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleLogout = async () => {
    setIsMenuOpen(false);
    setIsLoggingOut(true);
    try {
      await logout('manual');
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-tera-shell text-topbar-foreground border-b border-topbar-border shadow-md">
        <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* ESQUERDA: Menu mobile + Logo Tera + Pílula institucional */}
          <div className="flex items-center gap-3 min-w-0">
            {onOpenMobileMenu && (
              <button
                type="button"
                onClick={onOpenMobileMenu}
                aria-label="Abrir menu de navegação"
                className="inline-flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-topbar-foreground/20 bg-topbar-foreground/10 text-topbar-foreground hover:bg-topbar-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <Link
              to={resolvedHomeTo}
              className="flex items-center rounded-xl py-1 pr-2 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <TeraLogo tone="light" label={title} />
            </Link>

            {subtitle && subtitle.trim().length > 0 && (
              <span className="hidden xl:inline-flex items-center rounded-full border border-topbar-foreground/20 bg-topbar-foreground/10 px-3.5 py-1 text-xs font-medium text-topbar-foreground/90 whitespace-nowrap">
                {subtitle}
              </span>
            )}
          </div>

          {/* CENTRO: Informativo discreto do paciente selecionado */}
          {selectedPatient && (
            <div
              role="status"
              aria-live="polite"
              className="hidden lg:inline-flex items-center gap-2 rounded-full border border-warm-amber/55 bg-patient-dark-surface/80 px-3 py-1 text-xs text-topbar-foreground min-w-0"
            >
              <span className="h-2 w-2 shrink-0 rounded-full bg-warm-amber" aria-hidden="true" />
              <span className="text-topbar-muted">Paciente:</span>
              <span className="max-w-[150px] truncate font-semibold">{selectedPatient.name}</span>
              <button
                type="button"
                onClick={() => clinicalContext?.clearPatient()}
                aria-label="Desmarcar paciente selecionado"
                title="Desmarcar paciente"
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-topbar-muted hover:bg-topbar-foreground/20 hover:text-topbar-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* DIREITA: Toggle Light/Dark + Busca + Ações extras + Perfil */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Toggle alternância Light/Dark mode */}
            <button
              type="button"
              role="switch"
              aria-checked={isDark}
              aria-label="Alternar modo claro e escuro"
              title={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              onClick={toggleTheme}
              className="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border border-topbar-foreground/25 bg-topbar-foreground/10 p-1 transition-colors hover:bg-topbar-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  'inline-flex h-6 w-6 items-center justify-center rounded-full bg-cta-light text-cta-light-foreground shadow-xs transition-transform duration-200',
                  isDark ? 'translate-x-6' : 'translate-x-0',
                )}
              >
                {isDark ? (
                  <Moon className="h-3.5 w-3.5 text-cta-light-icon" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-warm-amber" aria-hidden="true" />
                )}
              </span>
            </button>

            {showSearch && (
              <>
                {/* Barra de busca fixa em telas sm+ */}
                <div className="hidden sm:flex h-9 w-44 md:w-56 lg:w-64 items-center gap-2 rounded-xl border border-topbar-foreground/20 bg-topbar-foreground/10 px-3 focus-within:border-highlight/70 focus-within:ring-2 focus-within:ring-ring transition-all">
                  <Search className="h-4 w-4 shrink-0 text-topbar-muted" aria-hidden="true" />
                  <input
                    type="search"
                    value={currentSearch}
                    onChange={(event) => updateSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        updateSearch('');
                      }
                    }}
                    placeholder={searchPlaceholder}
                    aria-label="Pesquisar"
                    className="w-full min-w-0 bg-transparent text-xs text-topbar-foreground placeholder:text-topbar-muted focus:outline-none"
                  />
                  {currentSearch && (
                    <button
                      type="button"
                      onClick={() => updateSearch('')}
                      aria-label="Limpar pesquisa"
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-topbar-muted hover:bg-topbar-foreground/15 hover:text-topbar-foreground transition-colors"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Busca expansível em telas muito pequenas (< sm) */}
                <div
                  className={cn(
                    'relative flex sm:hidden items-center transition-all duration-200 ease-out',
                    isMobileSearchOpen ? 'w-36' : 'w-9',
                  )}
                >
                  {isMobileSearchOpen ? (
                    <div className="flex h-9 w-full items-center gap-1.5 rounded-xl border border-highlight/60 bg-patient-dark-surface/90 px-2.5 focus-within:ring-2 focus-within:ring-ring transition-all">
                      <Search className="h-3.5 w-3.5 shrink-0 text-highlight" aria-hidden="true" />
                      <input
                        ref={mobileSearchInputRef}
                        type="search"
                        value={currentSearch}
                        onChange={(event) => updateSearch(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            updateSearch('');
                            setIsMobileSearchOpen(false);
                          }
                        }}
                        placeholder={searchPlaceholder}
                        aria-label="Pesquisar"
                        className="w-full min-w-0 bg-transparent text-xs text-topbar-foreground placeholder:text-topbar-muted focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          updateSearch('');
                          setIsMobileSearchOpen(false);
                        }}
                        aria-label="Fechar pesquisa"
                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-topbar-muted hover:text-topbar-foreground"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsMobileSearchOpen(true)}
                      aria-label="Abrir pesquisa"
                      aria-expanded={false}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-topbar-foreground/20 bg-topbar-foreground/10 text-topbar-foreground hover:bg-topbar-foreground/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Search className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </>
            )}

            {rightSlot}

            <div className="relative" ref={menuContainerRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-label="Menu do perfil do usuário"
                className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2.5 bg-topbar-foreground/10 hover:bg-topbar-foreground/20 border border-topbar-foreground/25 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cta-light text-cta-light-foreground text-xs font-extrabold ring-2 ring-topbar-foreground/40">
                  <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={`Foto de ${displayName}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span aria-hidden="true">{initials}</span>
                    )}
                  </span>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-warm-amber ring-2 ring-topbar"
                    aria-hidden="true"
                  />
                </span>

                <span className="hidden md:block max-w-[120px] truncate text-xs font-semibold text-topbar-foreground">
                  {firstName}
                </span>

                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-topbar-muted transition-transform duration-200',
                    isMenuOpen && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </button>

              {isMenuOpen && (
                <div
                  role="menu"
                  aria-label="Opções do usuário"
                  className="animate-modal-in absolute right-0 mt-2.5 w-72 origin-top-right rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl overflow-hidden z-50"
                >
                  {/* Cabeçalho do dropdown com resumo do usuário */}
                  <div className="border-b border-border bg-background p-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-primary-foreground text-sm font-extrabold ring-2 ring-brand-light/50">
                        {photoUrl ? (
                          <img
                            src={photoUrl}
                            alt={`Foto de ${displayName}`}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span aria-hidden="true">{initials}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-foreground">{displayName}</p>
                        {user && (
                          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                        )}
                      </div>
                    </div>
                    {user && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
                        <Badge variant="secondary">{ROLE_DISPLAY_NAMES[user.role]}</Badge>
                        {user.mfaEnabled && <Badge variant="success">MFA Ativo</Badge>}
                      </div>
                    )}
                  </div>

                  {/* Itens do menu */}
                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setIsEditModalOpen(true);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <UserPen className="h-4 w-4 text-primary" aria-hidden="true" />
                      <span>Editar dados do perfil</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setIsPlanModalOpen(true);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex items-center gap-3">
                        <CreditCard className="h-4 w-4 text-primary" aria-hidden="true" />
                        <span>Ver plano</span>
                      </span>
                      <span className="rounded-full border border-warm-amber/35 bg-warm-amber-subtle px-2 py-0.5 text-[10px] font-bold text-warm-amber-subtle-foreground">
                        Ativo
                      </span>
                    </button>

                    {user && !user.mfaEnabled && (
                      <Link
                        to="/mfa/configurar"
                        role="menuitem"
                        onClick={() => setIsMenuOpen(false)}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <ShieldCheck className="h-4 w-4 text-brand-light" aria-hidden="true" />
                        <span>Configurar MFA (2 etapas)</span>
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-border p-1.5">
                    <button
                      type="button"
                      role="menuitem"
                      disabled={isLoggingOut}
                      onClick={() => void handleLogout()}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{isLoggingOut ? 'Saindo...' : 'Sair'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {user && (
        <>
          <ProfileEditModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            user={user}
            currentDisplayName={displayName}
            currentPhotoUrl={photoUrl}
            currentPhone={phone}
            currentRegistration={registration}
            onSave={saveProfile}
          />
          <PlanModal
            isOpen={isPlanModalOpen}
            onClose={() => setIsPlanModalOpen(false)}
            user={user}
          />
        </>
      )}
    </>
  );
};
