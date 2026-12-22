import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ButterflyColor,
  DEFAULT_INVITATION_SETTINGS,
  HOST_ADMIN_EMAIL,
  InvitationSettings,
  PublicWish,
  RsvpPayload,
  RsvpRecord,
} from '../types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connection check (runs once quietly)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

// Blueprint validation constants synced with firebase-blueprint.json
const ISO_EVENT_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2})?$/;
const VALID_COLORS: readonly ButterflyColor[] = ['lilac', 'blush', 'champagne', 'mauve'];

function safeDocId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '')
      : `${Date.now()}${Math.floor(Math.random() * 1000000)}`;
  return `${prefix}_${random}`.slice(0, 80);
}

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

export function isVerifiedHostUser(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(emailVerified && email?.toLowerCase() === HOST_ADMIN_EMAIL.toLowerCase());
}

export async function checkIsHostAdmin(uid: string, email?: string | null, emailVerified?: boolean | null): Promise<boolean> {
  if (!emailVerified) return false;
  if (isVerifiedHostUser(email, emailVerified)) return true;
  try {
    const adminDoc = await getDoc(doc(db, 'admins', uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

export async function loadInvitationSettings(): Promise<InvitationSettings> {
  const path = 'settings/invitation';
  try {
    const snap = await getDoc(doc(db, 'settings', 'invitation'));
    if (!snap.exists()) {
      return DEFAULT_INVITATION_SETTINGS;
    }
    const data = snap.data();
    return {
      babyName: typeof data.babyName === 'string' ? data.babyName : DEFAULT_INVITATION_SETTINGS.babyName,
      subtitle: typeof data.subtitle === 'string' ? data.subtitle : DEFAULT_INVITATION_SETTINGS.subtitle,
      eventDateIso:
        typeof data.eventDateIso === 'string' && ISO_EVENT_DATE_REGEX.test(data.eventDateIso)
          ? data.eventDateIso
          : DEFAULT_INVITATION_SETTINGS.eventDateIso,
      dateLabel: typeof data.dateLabel === 'string' ? data.dateLabel : DEFAULT_INVITATION_SETTINGS.dateLabel,
      timeLabel: typeof data.timeLabel === 'string' ? data.timeLabel : DEFAULT_INVITATION_SETTINGS.timeLabel,
      venueName: typeof data.venueName === 'string' ? data.venueName : DEFAULT_INVITATION_SETTINGS.venueName,
      address: typeof data.address === 'string' ? data.address : DEFAULT_INVITATION_SETTINGS.address,
      dressCode: typeof data.dressCode === 'string' ? data.dressCode : DEFAULT_INVITATION_SETTINGS.dressCode,
      giftNote: typeof data.giftNote === 'string' ? data.giftNote : DEFAULT_INVITATION_SETTINGS.giftNote,
      hostSignature:
        typeof data.hostSignature === 'string' ? data.hostSignature : DEFAULT_INVITATION_SETTINGS.hostSignature,
      rsvpDeadline:
        typeof data.rsvpDeadline === 'string' ? data.rsvpDeadline : DEFAULT_INVITATION_SETTINGS.rsvpDeadline,
      welcomeMessage:
        typeof data.welcomeMessage === 'string' ? data.welcomeMessage : DEFAULT_INVITATION_SETTINGS.welcomeMessage,
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    // Gracefully fall back if offline/not yet created; log details
    console.warn(`Unable to fetch ${path}:`, error);
    return DEFAULT_INVITATION_SETTINGS;
  }
}

export async function saveInvitationSettings(settings: InvitationSettings): Promise<void> {
  const path = 'settings/invitation';
  const normalizedDateIso = ISO_EVENT_DATE_REGEX.test(settings.eventDateIso.trim())
    ? settings.eventDateIso.trim()
    : DEFAULT_INVITATION_SETTINGS.eventDateIso;

  const payload = {
    babyName: settings.babyName.trim().slice(0, 60) || DEFAULT_INVITATION_SETTINGS.babyName,
    subtitle: settings.subtitle.trim().slice(0, 120) || DEFAULT_INVITATION_SETTINGS.subtitle,
    eventDateIso: normalizedDateIso.slice(0, 40),
    dateLabel: settings.dateLabel.trim().slice(0, 80) || DEFAULT_INVITATION_SETTINGS.dateLabel,
    timeLabel: settings.timeLabel.trim().slice(0, 40) || DEFAULT_INVITATION_SETTINGS.timeLabel,
    venueName: settings.venueName.trim().slice(0, 100) || DEFAULT_INVITATION_SETTINGS.venueName,
    address: settings.address.trim().slice(0, 180) || DEFAULT_INVITATION_SETTINGS.address,
    dressCode: settings.dressCode.trim().slice(0, 160) || DEFAULT_INVITATION_SETTINGS.dressCode,
    giftNote: settings.giftNote.trim().slice(0, 240),
    hostSignature: settings.hostSignature.trim().slice(0, 100) || DEFAULT_INVITATION_SETTINGS.hostSignature,
    rsvpDeadline: settings.rsvpDeadline.trim().slice(0, 80) || DEFAULT_INVITATION_SETTINGS.rsvpDeadline,
    welcomeMessage: settings.welcomeMessage.trim().slice(0, 500) || DEFAULT_INVITATION_SETTINGS.welcomeMessage,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'invitation'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRsvp(input: RsvpPayload): Promise<string> {
  const guestName = input.guestName.trim().slice(0, 100);
  if (guestName.length < 2) {
    throw new Error('Por favor escribe tu nombre completo.');
  }

  const attending: 'yes' | 'no' = input.attending === 'no' ? 'no' : 'yes';
  const rawCount = Number.isFinite(input.guestCount) ? Math.floor(input.guestCount) : 1;
  const guestCount = attending === 'yes' ? Math.min(10, Math.max(1, rawCount)) : 0;

  const docId = safeDocId('rsvp');
  const path = `rsvps/${docId}`;

  const payload = {
    guestName,
    phone: input.phone.trim().slice(0, 30),
    attending,
    guestCount,
    companions: attending === 'yes' ? input.companions.trim().slice(0, 200) : '',
    dietaryNote: attending === 'yes' ? input.dietaryNote.trim().slice(0, 240) : '',
    message: input.message.trim().slice(0, 400),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'rsvps', docId), payload);
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addPublicWish(
  guestNameInput: string,
  messageInput: string,
  butterflyColorInput: ButterflyColor = 'lilac',
): Promise<PublicWish> {
  const guestName = guestNameInput.trim().slice(0, 80);
  const message = messageInput.trim().slice(0, 360);
  const butterflyColor: ButterflyColor = VALID_COLORS.includes(butterflyColorInput)
    ? butterflyColorInput
    : 'lilac';

  if (guestName.length < 2 || message.length < 2) {
    throw new Error('Escribe tu nombre y un mensaje para continuar.');
  }

  const docId = safeDocId('wish');
  const path = `publicWishes/${docId}`;

  const payload = {
    guestName,
    message,
    butterflyColor,
    visibility: 'public' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'publicWishes', docId), payload);
    return {
      id: docId,
      guestName,
      message,
      butterflyColor,
      visibility: 'public',
      createdAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadPublicWishes(): Promise<PublicWish[]> {
  const path = 'publicWishes';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(40),
    );
    const snap = await getDocs(q);
    const wishes: PublicWish[] = snap.docs.map((item) => {
      const data = item.data();
      const color: ButterflyColor = VALID_COLORS.includes(data.butterflyColor as ButterflyColor)
        ? (data.butterflyColor as ButterflyColor)
        : 'lilac';
      return {
        id: item.id,
        guestName: typeof data.guestName === 'string' ? data.guestName : '',
        message: typeof data.message === 'string' ? data.message : '',
        butterflyColor: color,
        visibility: 'public',
        createdAt: toDate(data.createdAt),
      };
    });
    return wishes.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadAllRsvps(): Promise<RsvpRecord[]> {
  const path = 'rsvps';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((item) => {
      const data = item.data();
      return {
        id: item.id,
        guestName: typeof data.guestName === 'string' ? data.guestName : '',
        phone: typeof data.phone === 'string' ? data.phone : '',
        attending: data.attending === 'no' ? 'no' : 'yes',
        guestCount: typeof data.guestCount === 'number' ? data.guestCount : 0,
        companions: typeof data.companions === 'string' ? data.companions : '',
        dietaryNote: typeof data.dietaryNote === 'string' ? data.dietaryNote : '',
        message: typeof data.message === 'string' ? data.message : '',
        createdAt: toDate(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteRsvp(rsvpId: string): Promise<void> {
  const path = `rsvps/${rsvpId}`;
  try {
    await deleteDoc(doc(db, 'rsvps', rsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deletePublicWish(wishId: string): Promise<void> {
  const path = `publicWishes/${wishId}`;
  try {
    await deleteDoc(doc(db, 'publicWishes', wishId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function escapeCsvCell(value: string | number): string {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportRsvpsToCsv(rsvps: RsvpRecord[], babyName: string): void {
  const headers = [
    'Invitado',
    'Asistencia',
    'Personas',
    'Acompañantes',
    'Teléfono',
    'Restricciones alimentarias',
    'Mensaje',
    'Fecha de respuesta',
  ];
  const rows = rsvps.map((r) => [
    escapeCsvCell(r.guestName),
    escapeCsvCell(r.attending === 'yes' ? 'Asistirá' : 'No asistirá'),
    escapeCsvCell(r.guestCount),
    escapeCsvCell(r.companions),
    escapeCsvCell(r.phone),
    escapeCsvCell(r.dietaryNote),
    escapeCsvCell(r.message),
    escapeCsvCell(r.createdAt ? r.createdAt.toLocaleString('es-ES') : ''),
  ]);
  const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `confirmaciones-baby-shower-${babyName.toLowerCase().replace(/[^a-z0-9]/g, '-')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function formatIcsTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

export function downloadCalendarIcs(settings: InvitationSettings): void {
  const start = new Date(settings.eventDateIso);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);
  const cleanSummary = `Baby Shower de ${settings.babyName}`;
  const cleanLocation = `${settings.venueName}, ${settings.address}`.replace(/\n/g, ' ');
  const cleanDesc = `${settings.subtitle}.`.replace(/\n/g, ' ');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Baby Shower Invitation//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@babyshower-invitation`,
    `DTSTART:${formatIcsTimestamp(start)}`,
    `DTEND:${formatIcsTimestamp(end)}`,
    `SUMMARY:${cleanSummary}`,
    `LOCATION:${cleanLocation}`,
    `DESCRIPTION:${cleanDesc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `baby-shower-${settings.babyName.toLowerCase().replace(/[^a-z0-9]/g, '-')}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}
