import { useState } from 'react';
import { ButterflyColor, BUTTERFLY_PALETTE_LABELS, PublicWish } from '../types';
import { addPublicWish } from '../lib/firebase';
import { audioEngine } from '../lib/audioEngine';
import { ButterflySvg } from './ButterflySvg';

interface WishesSectionProps {
  babyName: string;
  wishes: PublicWish[];
  loading: boolean;
  onWishCreated: (wish: PublicWish) => void;
  onCelebrate: (x: number, y: number, count?: number) => void;
}

const COLOR_OPTIONS: { id: ButterflyColor; swatch: string }[] = [
  { id: 'lilac', swatch: '#C7AED1' },
  { id: 'blush', swatch: '#E5BAC6' },
  { id: 'champagne', swatch: '#E7D6BC' },
  { id: 'mauve', swatch: '#A482A6' },
];

export function WishesSection({
  babyName,
  wishes,
  loading,
  onWishCreated,
  onCelebrate,
}: WishesSectionProps) {
  const [showForm, setShowForm] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [message, setMessage] = useState('');
  const [color, setColor] = useState<ButterflyColor>('lilac');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handlePost = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    if (guestName.trim().length < 2 || message.trim().length < 2) {
      setErrorMsg('Escribe tu nombre y un breve deseo para publicar.');
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    setSubmitting(true);
    try {
      const created = await addPublicWish(guestName, message, color);
      onWishCreated(created);
      setGuestName('');
      setMessage('');
      setShowForm(false);
      audioEngine.playButterflyBurst();
      onCelebrate(rect.left + rect.width / 2, rect.top + 40, 10);
    } catch {
      setErrorMsg('No pudimos publicar tu mensaje. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="deseos" className="py-20 sm:py-24 px-5 sm:px-8 border-t border-[#ECE0EA] scroll-mt-20">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <p className="text-xs tracking-[0.18em] text-[#7E5B7C] mb-2">
              Libro de recuerdos
            </p>
            <h2 className="font-display text-[clamp(2rem,4vw,2.75rem)] font-semibold text-[#5D3F5B] leading-tight text-balance">
              Buenos deseos para {babyName}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSoftTap();
              setShowForm((prev) => !prev);
            }}
            className="self-start sm:self-auto px-5 py-2.5 rounded-full border border-[#CBB4C9] text-sm font-medium text-[#5D3F5B] hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {showForm ? 'Cancelar' : 'Escribir un deseo'}
          </button>
        </div>

        {showForm && (
          <form
            onSubmit={handlePost}
            className="mb-12 max-w-2xl bg-white border border-[#E3D5E0] rounded-2xl p-6 shadow-[0_12px_32px_-20px_rgba(93,63,91,0.2)] space-y-4"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="wish-name" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                  Tu nombre
                </label>
                <input
                  id="wish-name"
                  type="text"
                  maxLength={80}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Ej. Tía Laura"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] focus:outline-none focus:border-[#7E5B7C]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                  Color de tu mariposa
                </span>
                <div className="flex items-center gap-3 h-[42px]">
                  {COLOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playButterflyChime(COLOR_OPTIONS.indexOf(opt));
                        setColor(opt.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        color === opt.id ? 'bg-[#F3EAF2] text-[#5D3F5B] font-medium' : 'text-[#6B5869] hover:bg-[#FAF5F9]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <span className="hidden md:inline">{BUTTERFLY_PALETTE_LABELS[opt.id]}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="wish-message" className="block text-xs font-medium text-[#5D3F5B] mb-1.5">
                Mensaje de cariño
              </label>
              <textarea
                id="wish-message"
                rows={3}
                maxLength={360}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={`Deja una bendición o consejo para ${babyName}...`}
                className="w-full px-4 py-2.5 rounded-xl bg-[#FCFAFB] border border-[#DFD2DD] text-sm text-[#3E303D] focus:outline-none focus:border-[#7E5B7C] resize-none"
              />
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs text-[#8E3249]">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-full bg-[#5D3F5B] text-white text-sm font-medium hover:bg-[#482F47] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Publicando...' : 'Publicar deseo'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-sm text-[#6B5869] py-8 text-center">Cargando buenos deseos...</p>
        ) : wishes.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-[#DCCBD9] rounded-3xl bg-white/55 px-6">
            <div className="flex justify-center mb-3 opacity-85">
              <ButterflySvg color="lilac" size={46} flapSpeed="1.6s" idSuffix="wish-empty" />
            </div>
            <p className="font-display text-2xl text-[#5D3F5B] mb-1">
              Sé el primero en dejar un mensaje
            </p>
            <p className="text-sm text-[#6B5869]">
              Cada deseo acompañará a {babyName} como un hermoso recuerdo de su llegada.
            </p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {wishes.map((wish, idx) => (
              <article
                key={wish.id}
                onClick={(e) => {
                  audioEngine.playButterflyChime(idx);
                  onCelebrate(e.clientX, e.clientY, 3);
                }}
                className="group bg-white/90 border border-[#E5D9E3] rounded-2xl p-6 hover:shadow-[0_14px_30px_-20px_rgba(93,63,91,0.28)] transition-all duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="font-display text-xl font-semibold text-[#5D3F5B] leading-snug">
                      {wish.guestName}
                    </h3>
                    <ButterflySvg
                      color={wish.butterflyColor}
                      size={28}
                      flapSpeed="1.6s"
                      idSuffix={`w-${wish.id}`}
                      className="shrink-0 transition-transform duration-200 group-hover:scale-110"
                    />
                  </div>
                  <p className="text-sm text-[#4B3D47] leading-relaxed">
                    “{wish.message}”
                  </p>
                </div>

                {wish.createdAt && (
                  <p className="mt-5 text-[11px] text-[#837181]">
                    {wish.createdAt.toLocaleDateString('es-ES', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
