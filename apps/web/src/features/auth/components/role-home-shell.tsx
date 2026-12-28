import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { ROLE_HOME_ROUTES } from '@fono/shared';
import { AppTopbar } from '@/components/layout/app-topbar';
import { TeraSidebarFooter } from '@/components/layout/tera-logo';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { cn } from '@/lib/utils';
import { useAuth } from '../hooks/use-auth';

export interface RoleNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  badge?: number;
}

export interface RoleHomeShellProps {
  roleLabel?: string | undefined;
  pageTitle?: string | undefined;
  pageSubtitle?: string | undefined;
  navItems: readonly RoleNavItem[];
  showOptionalMfaAction?: boolean;
  children: React.ReactNode;
}

export function RoleHomeShell({
  roleLabel,
  pageTitle,
  navItems,
  showOptionalMfaAction = false,
  children,
}: RoleHomeShellProps) {
  const { session } = useAuth();
  const location = useLocation();
  const [activeNav, setActiveNav] = React.useState(navItems[0]?.id ?? 'overview');
  const [isSidebarCollapsed, toggleSidebarCollapsed] = useSidebarCollapsed();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const isNavItemSelected = (item: RoleNavItem) => {
    if (!item.to) return false;
    if (location.pathname === item.to) return true;
    if (item.to === '/jogos') {
      return (
        (location.pathname.startsWith('/jogos/') && location.pathname !== '/jogos/historico') ||
        location.pathname.startsWith('/exercicios/')
      );
    }
    return false;
  };

  const hasRouteMatch = navItems.some(isNavItemSelected);

  const user = session?.user;
  const homeTo = user ? ROLE_HOME_ROUTES[user.role] : '/';
  const isHomeRoute =
    location.pathname === homeTo || location.pathname === '/' || location.pathname === '/dashboard';

  const exactNavMatch = navItems.find((item) => item.to && location.pathname === item.to);
  const activeNavItem =
    exactNavMatch ??
    (hasRouteMatch
      ? navItems.find(isNavItemSelected)
      : navItems.find((item) => item.id === activeNav));

  const topbarTitle = isHomeRoute
    ? undefined
    : exactNavMatch
      ? exactNavMatch.label
      : (pageTitle ?? activeNavItem?.label);

  const renderNavItems = (collapsed: boolean) => (
    <nav className="space-y-1.5" aria-label="Menu principal">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isSelected = hasRouteMatch ? isNavItemSelected(item) : activeNav === item.id;
        const itemClasses = cn(
          'relative w-full flex items-center rounded-xl text-sm font-medium transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2.5',
          isSelected
            ? 'bg-sidebar-foreground/15 border border-sidebar-foreground/45 text-sidebar-foreground shadow-xs font-semibold'
            : 'border border-transparent text-sidebar-foreground/85 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground',
        );

        const activeIndicator = null;

        const renderContent = () => (
          <>
            <Icon
              className={cn('w-5 h-5 shrink-0', isSelected && 'text-highlight')}
              aria-hidden="true"
            />
            {!collapsed && (
              <span className="flex flex-1 items-center justify-between gap-2 min-w-0">
                <span
                  className={cn(
                    'font-session uppercase tracking-[0.12em] text-[11px] truncate',
                    isSelected ? 'font-semibold' : 'font-medium',
                  )}
                >
                  {item.label}
                </span>
                {typeof item.badge === 'number' && (
                  <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-warm-amber px-1.5 text-[10px] font-bold text-warm-amber-foreground tabular-nums">
                    {item.badge}
                  </span>
                )}
              </span>
            )}
          </>
        );

        if (item.to) {
          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={() => setIsMobileMenuOpen(false)}
              title={collapsed ? item.label : undefined}
              className={itemClasses}
            >
              {activeIndicator}
              {renderContent()}
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveNav(item.id);
              setIsMobileMenuOpen(false);
            }}
            title={collapsed ? item.label : undefined}
            className={itemClasses}
          >
            {activeIndicator}
            {renderContent()}
          </button>
        );
      })}
    </nav>
  );

  const renderMfaCard = (collapsed: boolean) =>
    showOptionalMfaAction && user && !user.mfaEnabled ? (
      collapsed ? (
        <div className="flex justify-center pb-2">
          <Link
            to="/mfa/configurar"
            title="Configurar autenticação em 2 etapas (MFA)"
            aria-label="Configurar autenticação em 2 etapas (MFA)"
            className="p-2.5 rounded-xl bg-sidebar-card border border-sidebar-card-border text-brand-light hover:bg-sidebar-foreground/20 transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl bg-sidebar-card border border-sidebar-card-border p-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-light" aria-hidden="true" />
            <h4 className="font-bold text-xs text-sidebar-foreground">Segurança adicional</h4>
          </div>
          <p className="text-xs leading-relaxed text-sidebar-muted">
            Proteja sua conta ativando a verificação em duas etapas por aplicativo autenticador.
          </p>
          <Link
            to="/mfa/configurar"
            onClick={() => setIsMobileMenuOpen(false)}
            className="inline-flex w-full items-center justify-center py-2 px-3 rounded-xl bg-brand-light hover:bg-brand-light-hover text-brand-light-foreground font-bold text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Configurar autenticação em 2 etapas (MFA)
          </Link>
        </div>
      )
    ) : null;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans antialiased">
      <AppTopbar
        homeTo={homeTo}
        {...(topbarTitle ? { title: topbarTitle } : {})}
        {...(roleLabel ? { subtitle: roleLabel } : {})}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-surface-dark/60 backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-tera-shell text-sidebar-foreground border-r border-sidebar-border flex flex-col justify-between p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-bold uppercase tracking-wider text-sidebar-muted">
                  Navegação
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  aria-label="Fechar menu de navegação"
                  className="p-1.5 rounded-lg border border-sidebar-foreground/20 bg-sidebar-foreground/10 text-sidebar-foreground/80 hover:text-sidebar-foreground transition-colors"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              {renderNavItems(false)}
            </div>
            <div className="space-y-4">
              {renderMfaCard(false)}
              <TeraSidebarFooter collapsed={false} />
            </div>
          </aside>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <aside
          className={cn(
            'bg-tera-shell text-sidebar-foreground border-r border-sidebar-border shadow-md hidden md:flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out',
            isSidebarCollapsed ? 'w-20 p-3' : 'w-64 p-5',
          )}
        >
          <div className="space-y-5">
            <div
              className={cn(
                'flex items-center',
                isSidebarCollapsed ? 'justify-center' : 'justify-between px-2',
              )}
            >
              {!isSidebarCollapsed && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-sidebar-muted">
                  Navegação
                </span>
              )}
              <button
                type="button"
                onClick={toggleSidebarCollapsed}
                aria-label={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                title={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
                className="p-1.5 rounded-lg border border-sidebar-foreground/20 bg-sidebar-foreground/10 text-sidebar-foreground/80 hover:text-sidebar-foreground hover:bg-sidebar-foreground/20 transition-colors shrink-0 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {isSidebarCollapsed ? (
                  <ChevronRight className="w-4 h-4" />
                ) : (
                  <ChevronLeft className="w-4 h-4" />
                )}
              </button>
            </div>
            {renderNavItems(isSidebarCollapsed)}
          </div>

          <div>
            {renderMfaCard(isSidebarCollapsed)}
            <TeraSidebarFooter collapsed={isSidebarCollapsed} />
          </div>
        </aside>

        <main className="flex-1 flex flex-col p-6 lg:p-10 space-y-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
