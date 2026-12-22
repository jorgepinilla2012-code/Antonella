import { useEffect, useMemo, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import { Download, LogOut, Search, Trash2, X } from 'lucide-react';
import {
  auth,
  checkIsHostAdmin,
  deletePublicWish,
  deleteRsvp,
  exportRsvpsToCsv,
  googleProvider,
  loadAllRsvps,
  saveInvitationSettings,
} from '../lib/firebase';
import { InvitationSettings, PublicWish, RsvpRecord } from '../types';
import { audioEngine } from '../lib/audioEngine';

interface HostPanelProps {
  open: boolean;
  user: User | null;
  settings: InvitationSettings;
  wishes: PublicWish[];
  onClose: () => void;
  onSettingsUpdated: (next: InvitationSettings) => void;
  onWishDeleted: (id: string) => void;
}

type PanelTab = 'rsvps' | 'details' | 'wishes';
type RsvpFilter = 'all' | 'yes' | 'no';

export function HostPanel({
  open,
  user,
  settings,
  wishes,
  onClose,
  onSettingsUpdated,
  onWishDeleted,
}: HostPanelProps) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<PanelTab>('rsvps');
  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [loadingRsvps, setLoadingRsvps] = useState(false);
  const [filter, setFilter] = useState<RsvpFilter>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteWishId, setConfirmDeleteWishId] = useState<string | null>(null);

  const [draft, setDraft] = useState<InvitationSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  useEffect(() => {
    if (!open) return;
    if (!user) {
      setIsAdmin(false);
      return;
    }
    let active = true;
    setCheckingRole(true);
    checkIsHostAdmin(user.uid, user.email, user.emailVerified)
      .then((allowed) => {
        if (!active) return;
        setIsAdmin(allowed);
      })
      .finally(() => {
        if (active) setCheckingRole(false);
      });
    return () => {
      active = false;
    };
  }, [open, user]);

  useEffect(() => {
    if (!open || !isAdmin) return;
    let active = true;
    setLoadingRsvps(true);
    loadAllRsvps()
      .then((list) => {
        if (active) setRsvps(list);
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (active) setLoadingRsvps(false);
      });
    return () => {
      active = false;
    };
  }, [open, isAdmin]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const stats = useMemo(() => {
    const attendingResponses = rsvps.filter((r) => r.attending === 'yes');
    const declinedResponses = rsvps.filter((r) => r.attending === 'no');
    const totalPeople = attendingResponses.reduce((sum, r) => sum + (r.guestCount || 0), 0);
    return {
      totalResponses: rsvps.length,
      attendingResponses: attendingResponses.length,
      declinedResponses: declinedResponses.length,
      totalPeople,
    };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rsvps.filter((r) => {
      if (filter !== 'all' && r.attending !== filter) return false;
      if (!term) return true;
      return (
        r.guestName.toLowerCase().includes(term) ||
        r.companions.toLowerCase().includes(term) ||
        r.message.toLowerCase().includes(term)
      );
    });
  }, [rsvps, filter, search]);

  if (!open) return null;

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      console.error('Firebase signInWithPopup error:', code, err);
      const hostname = typeof window !== 'undefined' ? window.location.hostname : '';

      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `El dominio "${hostname}" aún no está autorizado en Firebase Authentication. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains.`,
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError('El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes para este sitio e intenta de nuevo.');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('Se cerró la ventana de inicio de sesión antes de completar el acceso.');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('No hubo conexión con el servicio de autenticación. Revisa tu internet e intenta nuevamente.');
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError('El acceso con Google no está habilitado en la configuración de Firebase Authentication.');
      } else {
        setAuthError(
          `No pudimos iniciar sesión con Google${code ? ` (${code})` : ''}. Verifica que las ventanas emergentes estén permitidas y que el dominio "${hostname}" esté autorizado en Firebase.`,
        );
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRsvps([]);
    setIsAdmin(false);
  };

  const handleDeleteRsvp = async (id: string) => {
    try {
      await deleteRsvp(id);
      setRsvps((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
      audioEngine.playSoftTap();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteWish = async (id: string) => {
    try {
      await deletePublicWish(id);
      onWishDeleted(id);
      setConfirmDeleteWishId(null);
      audioEngine.playSoftTap();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSettingsSavedMsg(null);
    setSettingsError(null);
    setSavingSettings(true);
    try {
      await saveInvitationSettings(draft);
      onSettingsUpdated(draft);
      setSettingsSavedMsg('Los cambios fueron guardados en la invitación.');
      audioEngine.playButterflyChime(2);
    } catch {
      setSettingsError('No se pudieron guardar los cambios. Verifica que la fecha tenga el formato correcto.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#322231]/55 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Panel del anfitrión"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#FBF8F6] border border-[#DFD0DD] rounded-3xl shadow-[0_26px_64px_-22px_rgba(45,28,44,0.45)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 sm:px-8 py-5 bg-white border-b border-[#E7DBE5]">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#5D3F5B]">
              Panel de anfitrión
            </h2>
            <p className="text-xs text-[#6B5869] mt-0.5">
              Lista privada de confirmaciones y edición de la invitación
            </p>
          </div>
          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#DFD0DD] text-xs text-[#5D3F5B] hover:bg-[#F7F1F6] cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-full text-[#5D3F5B] hover:bg-[#F5EDF4] transition-colors cursor-pointer"
              aria-label="Cerrar panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6">
          {!user ? (
            <div className="max-w-sm mx-auto text-center py-12">
              <p className="font-display text-2xl text-[#5D3F5B] mb-2">
                Acceso exclusivo para anfitriones
              </p>
              <p className="text-sm text-[#6B5869] leading-relaxed mb-7">
                Inicia sesión con tu cuenta de Google para ver los teléfonos y confirmaciones privadas, exportar la lista o editar los detalles del evento.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="px-6 py-3 rounded-full bg-[#5D3F5B] text-white text-sm font-medium hover:bg-[#482F47] transition-colors cursor-pointer"
              >
                Iniciar sesión con Google
              </button>
              {authError && (
                <p role="alert" className="mt-4 text-xs text-[#8E3249]">
                  {authError}
                </p>
              )}
            </div>
          ) : checkingRole ? (
            <p className="py-12 text-center text-sm text-[#6B5869]">Verificando permisos...</p>
          ) : !isAdmin ? (
            <div className="max-w-md mx-auto text-center py-12">
              <p className="font-display text-2xl text-[#5D3F5B] mb-2">
                Cuenta sin permisos de anfitrión
              </p>
              <p className="text-sm text-[#6B5869] leading-relaxed mb-6">
                Iniciaste sesión como <span className="font-medium text-[#3E303D]">{user.email}</span>. Para proteger la privacidad de los invitados, solo la cuenta anfitriona puede consultar las confirmaciones.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="px-5 py-2.5 rounded-full border border-[#D4C0D2] text-sm text-[#5D3F5B] hover:bg-white cursor-pointer"
              >
                Cambiar de cuenta
              </button>
            </div>
          ) : (
            <div>
              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE7EE] rounded-xl mb-6 w-fit">
                {[
                  { id: 'rsvps' as PanelTab, label: `Confirmaciones (${stats.totalResponses})` },
                  { id: 'details' as PanelTab, label: 'Editar invitación' },
                  { id: 'wishes' as PanelTab, label: `Deseos (${wishes.length})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playSoftTap();
                      setTab(item.id);
                    }}
                    className={`px-4 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      tab === item.id
                        ? 'bg-white text-[#5D3F5B] shadow-xs'
                        : 'text-[#6B5869] hover:text-[#5D3F5B]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {tab === 'rsvps' && (
                <div className="space-y-6">
                  {/* Summary metrics strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-y border-[#E3D5E0] py-4">
                    <div>
                      <p className="text-[11px] text-[#6B5869]">Respuestas</p>
                      <p className="font-display text-3xl font-semibold text-[#5D3F5B] tabular-nums">
                        {stats.totalResponses}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6B5869]">Personas confirmadas</p>
                      <p className="font-display text-3xl font-semibold text-[#5D3F5B] tabular-nums">
                        {stats.totalPeople}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6B5869]">Familias que asisten</p>
                      <p className="font-display text-3xl font-semibold text-[#5D3F5B] tabular-nums">
                        {stats.attendingResponses}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#6B5869]">No podrán asistir</p>
                      <p className="font-display text-3xl font-semibold text-[#6B5869] tabular-nums">
                        {stats.declinedResponses}
                      </p>
                    </div>
                  </div>

                  {/* Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-[#8A7688] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="search"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Buscar invitado..."
                          className="pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#DFD2DD] text-xs text-[#3E303D] focus:outline-none focus:border-[#7E5B7C]"
                        />
                      </div>

                      <div className="flex items-center gap-1 p-0.5 bg-[#EFE7EE] rounded-lg">
                        {[
                          { id: 'all' as RsvpFilter, label: 'Todos' },
                          { id: 'yes' as RsvpFilter, label: 'Asistirán' },
                          { id: 'no' as RsvpFilter, label: 'No asisten' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFilter(opt.id)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                              filter === opt.id ? 'bg-white text-[#5D3F5B] shadow-xs' : 'text-[#6B5869]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={rsvps.length === 0}
                      onClick={() => exportRsvpsToCsv(rsvps, settings.babyName)}
                      className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D4C0D2] bg-white text-xs font-medium text-[#5D3F5B] hover:bg-[#FAF5F9] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Exportar CSV</span>
                    </button>
                  </div>

                  {loadingRsvps ? (
                    <p className="text-sm text-[#6B5869] py-8 text-center">Cargando lista...</p>
                  ) : filteredRsvps.length === 0 ? (
                    <p className="text-sm text-[#6B5869] py-10 text-center bg-white rounded-2xl border border-[#EAE0E8]">
                      Aún no hay confirmaciones para mostrar con este filtro.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E9DCE7] bg-white rounded-2xl border border-[#E3D5E0] overflow-hidden">
                      {filteredRsvps.map((item) => (
                        <div key={item.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                              <span className="font-semibold text-[#5D3F5B]">{item.guestName}</span>
                              <span aria-hidden="true" className="text-[#C7B4C5]">·</span>
                              <span
                                className={
                                  item.attending === 'yes'
                                    ? 'text-xs font-medium text-[#4F6D59]'
                                    : 'text-xs font-medium text-[#8B5C69]'
                                }
                              >
                                {item.attending === 'yes'
                                  ? `Asistirá (${item.guestCount} ${item.guestCount === 1 ? 'persona' : 'personas'})`
                                  : 'No podrá asistir'}
                              </span>
                            </div>

                            {(item.phone || item.companions || item.dietaryNote) && (
                              <p className="text-xs text-[#6B5869] leading-relaxed">
                                {item.phone && <span>Tel: {item.phone}</span>}
                                {item.phone && (item.companions || item.dietaryNote) && <span> · </span>}
                                {item.companions && <span>Acompañantes: {item.companions}</span>}
                                {item.companions && item.dietaryNote && <span> · </span>}
                                {item.dietaryNote && <span>Notas: {item.dietaryNote}</span>}
                              </p>
                            )}

                            {item.message && (
                              <p className="text-xs italic text-[#4B3D47]">“{item.message}”</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {confirmDeleteId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRsvp(item.id)}
                                  className="px-2.5 py-1 rounded-md bg-[#8E3249] text-white text-[11px] font-medium cursor-pointer"
                                >
                                  Eliminar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1 rounded-md border border-[#DFD2DD] text-[11px] text-[#6B5869] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="p-1.5 rounded-lg text-[#8A7688] hover:text-[#8E3249] hover:bg-[#FDF1F4] transition-colors cursor-pointer"
                                aria-label={`Eliminar confirmación de ${item.guestName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'details' && (
                <form onSubmit={handleSaveSettings} className="space-y-4 max-w-2xl">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Nombre del bebé</label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={draft.babyName}
                        onChange={(e) => setDraft({ ...draft, babyName: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Subtítulo</label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={draft.subtitle}
                        onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Fecha ISO (cuenta regresiva)</label>
                      <input
                        type="text"
                        required
                        value={draft.eventDateIso}
                        onChange={(e) => setDraft({ ...draft, eventDateIso: e.target.value })}
                        placeholder="2027-01-16T16:00:00"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Texto de fecha</label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={draft.dateLabel}
                        onChange={(e) => setDraft({ ...draft, dateLabel: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Hora</label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={draft.timeLabel}
                        onChange={(e) => setDraft({ ...draft, timeLabel: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Nombre del lugar</label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={draft.venueName}
                        onChange={(e) => setDraft({ ...draft, venueName: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Dirección</label>
                      <input
                        type="text"
                        required
                        maxLength={180}
                        value={draft.address}
                        onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Fecha límite de confirmación</label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draft.rsvpDeadline}
                      onChange={(e) => setDraft({ ...draft, rsvpDeadline: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Nota sobre regalos</label>
                    <input
                      type="text"
                      maxLength={240}
                      value={draft.giftNote}
                      onChange={(e) => setDraft({ ...draft, giftNote: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Mensaje de bienvenida</label>
                    <textarea
                      rows={3}
                      required
                      maxLength={500}
                      value={draft.welcomeMessage}
                      onChange={(e) => setDraft({ ...draft, welcomeMessage: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm resize-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5D3F5B] mb-1">Firma de los anfitriones</label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={draft.hostSignature}
                      onChange={(e) => setDraft({ ...draft, hostSignature: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#DFD2DD] text-sm"
                    />
                  </div>

                  {settingsSavedMsg && (
                    <p className="text-xs text-[#3C6047] bg-[#EFF7F1] border border-[#CBE0D1] px-4 py-2 rounded-xl">
                      {settingsSavedMsg}
                    </p>
                  )}
                  {settingsError && (
                    <p className="text-xs text-[#8E3249] bg-[#FDF1F4] border border-[#ECCAD3] px-4 py-2 rounded-xl">
                      {settingsError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="px-6 py-2.5 rounded-full bg-[#5D3F5B] text-white text-sm font-medium hover:bg-[#482F47] disabled:opacity-60 cursor-pointer"
                  >
                    {savingSettings ? 'Guardando...' : 'Guardar cambios'}
                  </button>
                </form>
              )}

              {tab === 'wishes' && (
                <div className="space-y-3">
                  {wishes.length === 0 ? (
                    <p className="text-sm text-[#6B5869] py-10 text-center bg-white rounded-2xl border border-[#EAE0E8]">
                      Aún no hay buenos deseos publicados.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E9DCE7] bg-white rounded-2xl border border-[#E3D5E0]">
                      {wishes.map((w) => (
                        <div key={w.id} className="p-4 flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-[#5D3F5B]">{w.guestName}</p>
                            <p className="text-xs text-[#4B3D47] mt-0.5 leading-relaxed">“{w.message}”</p>
                          </div>
                          {confirmDeleteWishId === w.id ? (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleDeleteWish(w.id)}
                                className="px-2.5 py-1 rounded-md bg-[#8E3249] text-white text-[11px] cursor-pointer"
                              >
                                Eliminar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteWishId(null)}
                                className="px-2.5 py-1 rounded-md border border-[#DFD2DD] text-[11px] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteWishId(w.id)}
                              className="p-1.5 rounded-lg text-[#8A7688] hover:text-[#8E3249] hover:bg-[#FDF1F4] cursor-pointer shrink-0"
                              aria-label={`Eliminar deseo de ${w.guestName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
