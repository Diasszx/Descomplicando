import * as React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ShieldCheck, X, type LucideIcon } from 'lucide-react';
import { ROLE_HOME_ROUTES } from '@fono/shared';
import { AppTopbar } from '@/components/layout/app-topbar';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { cn } from '@/lib/utils';
import { useAuth } from '../hooks/use-auth';

export interface RoleNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
}

export interface RoleHomeShellProps {
  roleLabel: string;
  pageTitle?: string | undefined;
  pageSubtitle?: string | undefined;
  navItems: readonly RoleNavItem[];
  showOptionalMfaAction?: boolean;
  children: React.ReactNode;
}

export function RoleHomeShell({
  roleLabel,
  pageTitle,
  pageSubtitle,
  navItems,
  showOptionalMfaAction = false,
  children,
}: RoleHomeShellProps) {
  const { session } = useAuth();
  const location = useLocation();
  const [activeNav, setActiveNav] = React.useState(navItems[0]?.id ?? 'overview');
  const [isSidebarCollapsed, toggleSidebarCollapsed] = useSidebarCollapsed();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const hasRouteMatch = navItems.some(
    (item) => item.to && (location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)),
  );

  const user = session?.user;
  const homeTo = user ? ROLE_HOME_ROUTES[user.role] : '/';

  const renderNavItems = (collapsed: boolean) => (
    <nav className="space-y-1.5" aria-label="Menu principal">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isRouteSelected = item.to
          ? location.pathname === item.to ||
            (item.to !== '/jogos/historico' &&
              item.to === '/jogos' &&
              location.pathname.startsWith('/jogos/') &&
              location.pathname !== '/jogos/historico')
          : false;
        const isSelected = hasRouteMatch ? isRouteSelected : activeNav === item.id;
        const itemClasses = cn(
          'relative w-full flex items-center rounded-xl text-sm font-medium transition-all duration-200',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          collapsed ? 'justify-center p-3' : 'gap-3 px-3.5 py-2.5',
          isSelected
            ? 'bg-sidebar-foreground/15 text-sidebar-foreground shadow-xs ring-1 ring-sidebar-foreground/25 font-semibold'
            : 'text-sidebar-foreground/80 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground',
        );

        const activeIndicator = isSelected && (
          <span
            className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-highlight"
            aria-hidden="true"
          />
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
              <Icon
                className={cn('w-5 h-5 shrink-0', isSelected && 'text-highlight')}
                aria-hidden="true"
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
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
            <Icon
              className={cn('w-5 h-5 shrink-0', isSelected && 'text-highlight')}
              aria-hidden="true"
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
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
            className="p-2.5 rounded-xl bg-sidebar-foreground/10 border border-sidebar-foreground/20 text-brand-light hover:bg-sidebar-foreground/20 transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl bg-sidebar-foreground/10 border border-sidebar-foreground/20 p-4 space-y-2.5">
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
    <div className="min-h-screen bg-app-gradient text-foreground flex flex-col font-sans antialiased">
      <AppTopbar
        homeTo={homeTo}
        subtitle={roleLabel}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-surface-dark/60 backdrop-blur-xs"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-surface-dark/95 backdrop-blur-lg text-sidebar-foreground border-r border-sidebar-foreground/15 flex flex-col justify-between p-5 shadow-2xl"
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
            {renderMfaCard(false)}
          </aside>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        <aside
          className={cn(
            'bg-shell-bar text-sidebar-foreground border-r border-sidebar-foreground/15 hidden md:flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out',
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

          {renderMfaCard(isSidebarCollapsed)}
        </aside>

        <main className="flex-1 flex flex-col p-6 lg:p-10 space-y-8 overflow-y-auto">
          {(pageTitle || pageSubtitle) && (
            <header>
              {pageTitle && (
                <h1 className="text-2xl lg:text-3xl font-extrabold text-canvas-foreground tracking-tight drop-shadow-xs">
                  {pageTitle}
                </h1>
              )}
              {pageSubtitle && (
                <p className="text-sm text-canvas-muted mt-0.5">{pageSubtitle}</p>
              )}
            </header>
          )}

          {children}
        </main>
      </div>
    </div>
  );
}
