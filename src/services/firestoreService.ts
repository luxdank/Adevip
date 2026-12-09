import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import type { ChannelId } from '../data/adevipContent';
import { auth, db } from '../firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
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
  path: string | null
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export type PrayerCategory = 'salvacao' | 'saude' | 'familia' | 'paz' | 'agradecimento' | 'outro';
export type PrayerStatus = 'new' | 'praying' | 'contacted';

export interface PrayerRequestInput {
  displayName: string;
  category?: PrayerCategory;
  message: string;
  contactMethod?: 'none' | 'whatsapp';
  contactValue?: string;
  consentAccepted: boolean;
}

export interface PrayerRequestRecord extends PrayerRequestInput {
  id: string;
  status: PrayerStatus;
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClickMetricRecord {
  channelId: ChannelId;
  label: string;
  count: number;
  updatedAt: Timestamp | null;
}

export interface PastoralMemberRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'pastor' | 'intercessor';
  createdAt: Timestamp | null;
}

type FirestoreChannelId =
  | 'conhecer_jesus'
  | 'pedido_oracao'
  | 'conhecer_igreja'
  | 'youtube_mensagens'
  | 'whatsapp_equipe'
  | 'instagram_adevip'
  | 'busca_semantica';

const CHANNEL_LABELS: Record<FirestoreChannelId, string> = {
  conhecer_jesus: '01. Quero conhecer Jesus',
  pedido_oracao: '02. Preciso de oração',
  conhecer_igreja: '03. Como chegar na ADEVIP',
  youtube_mensagens: '04. Quero assistir às mensagens',
  whatsapp_equipe: 'WhatsApp da Equipe',
  instagram_adevip: 'Instagram ADEVIP',
  busca_semantica: 'Busca Semântica (Esperança)',
};

function toFirestoreChannelId(channelId: ChannelId): FirestoreChannelId {
  if (channelId === 'quero_aceitar_jesus') return 'conhecer_jesus';
  if (channelId === 'google_maps') return 'conhecer_igreja';
  return channelId;
}

export async function recordPathwayClick(channelId: ChannelId): Promise<void> {
  const firestoreChannel = toFirestoreChannelId(channelId);
  const path = `clickMetrics/${firestoreChannel}`;
  const ref = doc(db, 'clickMetrics', firestoreChannel);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        tx.set(ref, {
          channelId: firestoreChannel,
          label: CHANNEL_LABELS[firestoreChannel],
          count: 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        const currentCount = typeof snap.data().count === 'number' ? snap.data().count : 0;
        tx.update(ref, {
          count: currentCount + 1,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    // Non-blocking for visitor navigation, but log structured context if rules reject
    console.warn('Click metric not recorded:', error instanceof Error ? error.message : error);
    void path;
  }
}

export async function submitPrayerRequest(input: PrayerRequestInput): Promise<string> {
  const requestId = `pr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `prayerRequests/${requestId}`;
  const sanitizedName = (input.displayName.trim() || 'Anônimo').slice(0, 80);
  const sanitizedMessage = input.message.trim().slice(0, 1000);

  const payload: Record<string, unknown> = {
    displayName: sanitizedName,
    message: sanitizedMessage,
    status: 'new',
    consentAccepted: true,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'prayerRequests', requestId), payload);
    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function checkIsPastoralAuthorized(uid: string, email: string | null): Promise<boolean> {
  if (!uid) return false;
  if (email === 'lhgsdos@gmail.com') return true;
  const path = `pastoralTeam/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'pastoralTeam', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPrayerRequests(): Promise<PrayerRequestRecord[]> {
  const path = 'prayerRequests';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PrayerRequestRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updatePrayerRequestStatus(
  requestId: string,
  status: PrayerStatus
): Promise<void> {
  const path = `prayerRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'prayerRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePrayerRequest(requestId: string): Promise<void> {
  const path = `prayerRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'prayerRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchClickMetrics(): Promise<ClickMetricRecord[]> {
  const path = 'clickMetrics';
  try {
    const q = query(collection(db, path), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ClickMetricRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPastoralTeam(): Promise<PastoralMemberRecord[]> {
  const path = 'pastoralTeam';
  try {
    const q = query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PastoralMemberRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPastoralMember(member: {
  uid: string;
  email: string;
  displayName: string;
  role: 'pastor' | 'intercessor';
}): Promise<void> {
  const cleanUid = member.uid.trim();
  const path = `pastoralTeam/${cleanUid}`;
  try {
    await setDoc(doc(db, 'pastoralTeam', cleanUid), {
      uid: cleanUid,
      email: member.email.trim().slice(0, 120),
      displayName: member.displayName.trim().slice(0, 80),
      role: member.role,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export type FaithDecisionStatus = 'new' | 'contacted';

export interface FaithDecisionInput {
  name: string;
  whatsapp: string;
  neighborhood: string;
  consentAccepted: boolean;
}

export interface FaithDecisionRecord extends FaithDecisionInput {
  id: string;
  status: FaithDecisionStatus;
  createdAt: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function submitFaithDecision(input: FaithDecisionInput): Promise<string> {
  const decisionId = `fd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `faithDecisions/${decisionId}`;
  try {
    await setDoc(doc(db, 'faithDecisions', decisionId), {
      name: input.name.trim().slice(0, 80),
      whatsapp: input.whatsapp.trim().slice(0, 32),
      neighborhood: input.neighborhood.trim().slice(0, 80),
      status: 'new',
      consentAccepted: true,
      createdAt: serverTimestamp(),
    });
    return decisionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchFaithDecisions(): Promise<FaithDecisionRecord[]> {
  const path = 'faithDecisions';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FaithDecisionRecord, 'id'>),
      }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateFaithDecisionStatus(
  decisionId: string,
  status: FaithDecisionStatus
): Promise<void> {
  const path = `faithDecisions/${decisionId}`;
  try {
    await updateDoc(doc(db, 'faithDecisions', decisionId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFaithDecision(decisionId: string): Promise<void> {
  const path = `faithDecisions/${decisionId}`;
  try {
    await deleteDoc(doc(db, 'faithDecisions', decisionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
