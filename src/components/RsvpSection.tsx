import { useEffect, useState } from 'react';
import { CalendarPlus, Check, Minus, Plus, Send } from 'lucide-react';
import { ButterflyColor, InvitationSettings, PublicWish } from '../types';
import { addPublicWish, downloadCalendarIcs, saveRsvp } from '../lib/firebase';
import { audioEngine } from '../lib/audioEngine';
import { ButterflySvg } from './ButterflySvg';

const STORAGE_KEY = 'antonella_rsvp_submitted_v1';

interface SavedConfirmation {
  guestName: string;
  attending: 'yes' | 'no';
  guestCount: number;
}

interface RsvpSectionProps {
  settings: InvitationSettings;
  onCelebrate: (x: number, y: number, count?: number) => void;
  onWishCreated: (wish: PublicWish) => void;
}

const WISH_COLORS: { id: ButterflyColor; label: string; dot: string }[] = [
  { id: 'lilac', label: 'Lila', dot: '#C7AED1' },
  { id: 'blush', label: 'Rosa palo', dot: '#E5BAC6' },
  { id: 'champagne', label: 'Champán', dot: '#E7D6BC' },
  { id: 'mauve', label: 'Malva', dot: '#A482A6' },
];

export function RsvpSection({ settings, onCelebrate, onWishCreated }: RsvpSectionProps) {
  const [guestName, setGuestName] = useState('');
  const [phone, setPhone] = useState('');
  const [attending, setAttending] = useState<'yes' | 'no'>('yes');
  const [guestCount, setGuestCount] = useState(1);
  const [companions, setCompanions] = useState('');
  const [dietaryNote, setDietaryNote] = useState('');
  const [message, setMessage] = useState('');
  const [shareWishPublicly, setShareWishPublicly] = useState(true);
  const [butterflyColor, setButterflyColor] = useState<ButterflyColor>('lilac');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<SavedConfirmation | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SavedConfirmation;
        if (parsed && typeof parsed.guestName === 'string') {
          setConfirmation(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = guestName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Por favor escribe tu nombre completo para confirmar.');
      return;
    }

    const submitRect = e.currentTarget.getBoundingClientRect();
    setSubmitting(true);
    try {
      const finalCount = attending === 'yes' ? guestCount : 0;
      await saveRsvp({
        guestName: trimmedName,
        phone: phone.trim(),
        attending,
        guestCount: finalCount,
        companions: attending === 'yes' ? companions.trim() : '',
        dietaryNote: attending === 'yes' ? dietaryNote.trim() : '',
        message: message.trim(),
      });

      if (shareWishPublicly && message.trim().length >= 2) {
        const wish = await addPublicWish(trimmedName, message.trim(), butterflyColor);
        onWishCreated(wish);
      }

      const conf: SavedConfirmation = {
        guestName: trimmedName,
        attending,
        guestCount: finalCount,
      };
      setConfirmation(conf);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(conf));
      } catch {
        // Ignore storage errors
      }

      audioEngine.playRsvpCelebration();
      onCelebrate(
        submitRect.left + submitRect.width / 2,
        Math.max(180, submitRect.top + 80),
        18,
      );
    } catch (err) {
      console.error(err);
      setErrorMsg('No pudimos guardar tu confirmación en este momento. Intenta de nuevo en unos segundos.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForAnother = () => {
    audioEngine.playSoftTap();
    setConfirmation(null);
    setGuestName('');
    setPhone('');
    setAttending('yes');
    setGuestCount(1);
    setCompanions('');
    setDietaryNote('');
    setMessage('');
    setErrorMsg(null);
  };

  return (
    <section id="confirmar" className="py-20 sm:py-24 px-5 sm:px-8 scroll-mt-20">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-10">
          <div className="flex justify-center mb-3">
            <ButterflySvg color="blush" size={44} flapSpeed="1.4s" idSuffix="rsvp-hd" />
          </div>
          <h2 className="font-display text-[clamp(2rem,4vw,2.75rem)] font-semibold text-[#5D3F5B] leading-tight text-balance">
            Confirma tu asistencia
          </h2>
          <p className="mt-2.5 text-sm text-[#6B5869] max-w-md mx-auto leading-relaxed">
            Agradeceríamos recibir tu confirmación antes del{' '}
            <span className="font-medium text-[#5D3F5B]">{settings.rsvpDeadline}</span>.
          </p>
        </div>

        <div className="relative bg-white/95 border border-[#E3D5E0] rounded-3xl p-6 sm:p-10 shadow-[0_18px_46px_-26px_rgba(93,63,91,0.22)]">
          {confirmation ? (
            <div className="text-center py-6">
              <div className="w-14 h-14 mx-auto mb-5 rounded-full bg-[#F1E8F3] border border-[#D8C5DA] flex items-center justify-center text-[#5D3F5B]">
                <Check className="w-7 h-7" />
              </div>

              <h3 className="font-display text-3xl text-[#5D3F5B] font-semibold mb-2">
                {confirmation.attending === 'yes'
                  ? `¡Te esperamos, ${confirmation.guestName}!`
                  : `Gracias por avisar, ${confirmation.guestName}`}
              </h3>

              <p className="text-sm text-[#6B5869] leading-relaxed max-w-md mx-auto mb-7">
                {confirmation.attending === 'yes'
                  ? `Tu lugar quedó reservado para ${confirmation.guestCount} ${
                      confirmation.guestCount === 1 ? 'persona' : 'personas'
                    }. Qué alegría compartir la llegada de ${settings.babyName} contigo.`
                  : `Lamentaremos tu ausencia, pero agradecemos de corazón tu cariño hacia ${settings.babyName}.`}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {confirmation.attending === 'yes' && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSoftTap();
                      downloadCalendarIcs(settings);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#5D3F5B] text-white text-sm font-medium hover:bg-[#482F47] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CalendarPlus className="w-4 h-4 shrink-0" />
                    <span>Agregar al calendario</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={resetForAnother}
                  className="px-5 py-2.5 rounded-full border border-[#D8C5D5] text-sm text-[#5D3F5B] hover:bg-[#FAF5F9] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Confirmar a otro invitado
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Attendance segmented toggle */}
              <div>
                <span className="block text-xs font-medium text-[#5D3F5B] mb-2">
                  ¿Nos acompañarás?
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F6F0F5] rounded-xl border border-[#EAE0E9]">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSoftTap();
                      setAttending('yes');
                      if (guestCount < 1) setGuestCount(1);
                    }}
                    className={`py-2.5 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      attending === 'yes'
                        ? 'bg-white text-[#5D3F5B] shadow-xs'
                        : 'text-[#6B5869] hover:text-[#5D3F5B]'
                    }`}
                  >
                    Sí, allí estaré
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSoftTap();
                      setAttending('no');
                    }}
                    className={`py-2.5 px-3 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      attending === 'no'
                        ? 'bg-white text-[#5D3F5B] shadow-xs'
                        : 'text-[#6B5869] hover:text-[#5D3F5B]'
                    }`}
                  >
                    No podré asistir
                  </button>
                </div>
              </div>

              {/* Name & Phone */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rsvp-name" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                    Nombre completo *
                  </label>
                  <input
                    id="rsvp-name"
                    type="text"
                    required
                    maxLength={100}
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Ej. María González"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] placeholder:text-[#9D8B9B] focus:outline-none focus:border-[#7E5B7C] focus:ring-2 focus:ring-[#D7C1D6]/40 transition"
                  />
                </div>

                <div>
                  <label htmlFor="rsvp-phone" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                    Teléfono o WhatsApp (opcional)
                  </label>
                  <input
                    id="rsvp-phone"
                    type="tel"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Solo visible para anfitriones"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] placeholder:text-[#9D8B9B] focus:outline-none focus:border-[#7E5B7C] focus:ring-2 focus:ring-[#D7C1D6]/40 transition"
                  />
                </div>
              </div>

              {attending === 'yes' && (
                <div className="space-y-4">
                  <div className="grid sm:grid-cols-[160px_1fr] gap-4 items-end">
                    <div>
                      <span className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                        Total de personas
                      </span>
                      <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD]">
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playSoftTap();
                            setGuestCount((c) => Math.max(1, c - 1));
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[#5D3F5B] hover:bg-[#EFE7F0] transition-colors cursor-pointer"
                          aria-label="Restar persona"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-medium text-sm text-[#3E303D] tabular-nums w-8 text-center">
                          {guestCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            audioEngine.playSoftTap();
                            setGuestCount((c) => Math.min(10, c + 1));
                          }}
                          className="w-8 h-8 flex items-center justify-center rounded-lg text-[#5D3F5B] hover:bg-[#EFE7F0] transition-colors cursor-pointer"
                          aria-label="Sumar persona"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="rsvp-companions" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                        Nombres de acompañantes (opcional)
                      </label>
                      <input
                        id="rsvp-companions"
                        type="text"
                        maxLength={200}
                        value={companions}
                        onChange={(e) => setCompanions(e.target.value)}
                        placeholder="Ej. Carlos y Sofía"
                        className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] placeholder:text-[#9D8B9B] focus:outline-none focus:border-[#7E5B7C] focus:ring-2 focus:ring-[#D7C1D6]/40 transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="rsvp-diet" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                      Alergias o notas alimentarias (opcional)
                    </label>
                    <input
                      id="rsvp-diet"
                      type="text"
                      maxLength={240}
                      value={dietaryNote}
                      onChange={(e) => setDietaryNote(e.target.value)}
                      placeholder="Ej. Sin gluten, vegetariano..."
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] placeholder:text-[#9D8B9B] focus:outline-none focus:border-[#7E5B7C] focus:ring-2 focus:ring-[#D7C1D6]/40 transition"
                    />
                  </div>
                </div>
              )}

              {/* Message + optional public wish */}
              <div>
                <label htmlFor="rsvp-msg" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                  Dedicatoria o buenos deseos para {settings.babyName} (opcional)
                </label>
                <textarea
                  id="rsvp-msg"
                  rows={3}
                  maxLength={360}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={`Escribe unas palabras llenas de cariño para ${settings.babyName}...`}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] placeholder:text-[#9D8B9B] focus:outline-none focus:border-[#7E5B7C] focus:ring-2 focus:ring-[#D7C1D6]/40 transition resize-none"
                />

                {message.trim().length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#6B5869] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={shareWishPublicly}
                        onChange={(e) => setShareWishPublicly(e.target.checked)}
                        className="rounded border-[#C8B5C7] text-[#5D3F5B] focus:ring-[#7E5B7C]"
                      />
                      <span>Mostrar también en el muro de buenos deseos</span>
                    </label>

                    {shareWishPublicly && (
                      <div className="flex items-center gap-1.5" role="group" aria-label="Color de mariposa">
                        {WISH_COLORS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              audioEngine.playSoftTap();
                              setButterflyColor(item.id);
                            }}
                            title={item.label}
                            aria-label={`Color ${item.label}`}
                            className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                              butterflyColor === item.id ? 'scale-125 ring-2 ring-[#5D3F5B] ring-offset-1' : 'opacity-75 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: item.dot }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-[#8E3249] bg-[#FDF1F4] border border-[#ECCAD3] rounded-xl px-4 py-2.5">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#5D3F5B] text-white text-sm font-medium tracking-wide hover:bg-[#482F47] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-200 shadow-[0_10px_24px_-12px_rgba(93,63,91,0.55)] cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span>{submitting ? 'Guardando confirmación...' : 'Enviar confirmación'}</span>
              </button>

              <p className="text-center text-[11px] text-[#7E6C7C]">
                Tu teléfono y notas alimentarias son privados y solo los ven los anfitriones.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
