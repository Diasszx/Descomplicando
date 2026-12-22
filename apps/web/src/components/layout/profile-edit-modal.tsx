import * as React from 'react';
import { Camera, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { AuthUserProfile } from '@fono/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { SaveProfilePayload } from '@/features/auth/hooks/use-user-profile';

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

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

export interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUserProfile;
  currentDisplayName: string;
  currentPhotoUrl: string | null;
  currentPhone: string;
  currentRegistration: string;
  onSave: (data: SaveProfilePayload) => void;
}

export const ProfileEditModal: React.FC<ProfileEditModalProps> = ({
  isOpen,
  onClose,
  user,
  currentDisplayName,
  currentPhotoUrl,
  currentPhone,
  currentRegistration,
  onSave,
}) => {
  const [displayName, setDisplayName] = React.useState(currentDisplayName);
  const [photoDataUrl, setPhotoDataUrl] = React.useState<string | null>(currentPhotoUrl);
  const [phone, setPhone] = React.useState(currentPhone);
  const [registration, setRegistration] = React.useState(currentRegistration);
  const [nameError, setNameError] = React.useState<string | null>(null);
  const [photoError, setPhotoError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setDisplayName(currentDisplayName);
      setPhotoDataUrl(currentPhotoUrl);
      setPhone(currentPhone);
      setRegistration(currentRegistration);
      setNameError(null);
      setPhotoError(null);
    }
  }, [isOpen, currentDisplayName, currentPhotoUrl, currentPhone, currentRegistration]);

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const showRegistrationField = user.role === 'PROFISSIONAL' || user.role === 'AUTONOMO';

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setPhotoError('Envie uma imagem nos formatos PNG, JPG ou WebP.');
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('A imagem deve ter no máximo 2 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setPhotoError('Não foi possível ler a imagem selecionada.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setNameError('Informe um nome válido com pelo menos 2 caracteres.');
      return;
    }
    setNameError(null);
    onSave({
      displayName: trimmedName,
      photoDataUrl,
      phone: phone.trim(),
      registration: registration.trim(),
    });
    toast.success('Dados do perfil atualizados com sucesso!');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-dark/60 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="animate-modal-in w-full max-w-lg rounded-2xl border border-border bg-card text-card-foreground shadow-xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Cabeçalho do modal */}
        <div className="flex items-center justify-between gap-3 bg-surface-dark px-6 py-4 text-surface-dark-foreground">
          <div>
            <h2 id="profile-modal-title" className="text-base font-bold tracking-tight">
              Editar dados do perfil
            </h2>
            <p className="text-xs text-surface-dark-foreground/75">
              Personalize sua foto e informações exibidas no painel.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar edição de perfil"
            className="rounded-lg p-1.5 text-surface-dark-foreground/80 hover:bg-surface-dark-foreground/15 hover:text-surface-dark-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Seção da Foto de Perfil */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-border bg-background p-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xl font-extrabold text-primary-foreground ring-4 ring-brand-light/40 shadow-xs">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt={`Foto de ${displayName || user.name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span aria-hidden="true">{getInitials(displayName || user.name)}</span>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <p className="text-xs font-semibold text-foreground">Foto de perfil</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl gap-1.5"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  Alterar foto
                </Button>
                {photoDataUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setPhotoDataUrl(null);
                      setPhotoError(null);
                    }}
                    className="rounded-xl gap-1.5 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remover foto
                  </Button>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground">PNG, JPG ou WebP até 2 MB.</p>
              {photoError && <p className="text-xs font-medium text-destructive">{photoError}</p>}
            </div>
          </div>

          {/* Campos */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-display-name">Nome completo</Label>
              <Input
                id="profile-display-name"
                type="text"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Digite seu nome completo"
                required
                aria-invalid={Boolean(nameError)}
              />
              {nameError && <p className="text-xs font-medium text-destructive">{nameError}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-email">E-mail</Label>
              <Input id="profile-email" type="email" value={user.email} disabled />
              <p className="text-[11px] text-muted-foreground">Vinculado à sua conta de acesso.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Telefone (opcional)</Label>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="(00) 00000-0000"
                />
              </div>

              {showRegistrationField && (
                <div className="space-y-1.5">
                  <Label htmlFor="profile-registration">Registro CRFa (opcional)</Label>
                  <Input
                    id="profile-registration"
                    type="text"
                    value={registration}
                    onChange={(event) => setRegistration(event.target.value)}
                    placeholder="Ex.: CRFa 2-12345"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Ações */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">
              Cancelar
            </Button>
            <Button type="submit" variant="gamified" className="rounded-xl px-5">
              Salvar alterações
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
