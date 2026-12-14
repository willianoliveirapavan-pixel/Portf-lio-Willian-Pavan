import { initializeApp, getApps } from 'firebase/app';
import { 
  initializeFirestore,
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  query,
  getDocFromServer,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { VideoProject } from '../types';
import { isVideoFrom2025OrNewer } from '../utils/dateUtils';
import {
  sanitizeEmbedUrl,
  sanitizeMediaSourceUrl,
  sanitizePlainText,
  sanitizeThumbnailUrl,
  sanitizeVideoExternalUrl,
} from '../utils/securityUtils';

// Inicialização segura do app Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Inicialização resiliente do Firestore com auto-detecção de Long Polling para sandboxes/iframes
let firestoreDb;
try {
  firestoreDb = initializeFirestore(
    app,
    {
      experimentalAutoDetectLongPolling: true,
      localCache: typeof window !== 'undefined'
        ? persistentLocalCache({
            tabManager: persistentMultipleTabManager(),
          })
        : memoryLocalCache(),
    },
    firebaseConfig.firestoreDatabaseId
  );
} catch (e) {
  // Fallback caso já esteja inicializado
  firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = firestoreDb;
export const auth = getAuth(app);
export const VIDEOS_COLLECTION = 'videos';

// Tipagem para relatórios de erro estruturados do Firestore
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
  authState: {
    isAuthenticated: boolean;
    isAnonymous: boolean | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authState: {
      isAuthenticated: Boolean(auth.currentUser),
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
    operationType,
    path,
  };
  console.warn('Firestore Operation Notice:', JSON.stringify(errInfo));
}

// Teste de conexão não-bloqueante conforme diretriz da Skill
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error: any) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore: Operando em modo offline / cache local.');
    }
    return false;
  }
}

// Executar verificação inicial de conexão em segundo plano
if (typeof window !== 'undefined') {
  setTimeout(() => {
    testConnection().catch(() => {});
  }, 1000);
}

/**
 * Remove recursivamente propriedades undefined e sanitiza objetos para salvar no Firestore.
 */
export function sanitizeVideoRecord(video: VideoProject): VideoProject {
  const safeVideoUrl =
    sanitizeVideoExternalUrl(video.videoUrl) ||
    sanitizeMediaSourceUrl(video.videoUrl) ||
    '';
  const safeEmbedUrl =
    sanitizeEmbedUrl(video.embedUrl) ||
    sanitizeMediaSourceUrl(video.embedUrl) ||
    '';
  const safeThumbUrl = sanitizeThumbnailUrl(video.thumbnailUrl) || '';

  return {
    ...video,
    title: sanitizePlainText(video.title, 180),
    category: sanitizePlainText(video.category, 60),
    subcategory: video.subcategory ? sanitizePlainText(video.subcategory, 60) : undefined,
    clientName: video.clientName ? sanitizePlainText(video.clientName, 80) : undefined,
    duration: video.duration ? sanitizePlainText(video.duration, 20) : undefined,
    description: video.description ? sanitizePlainText(video.description, 1500) : undefined,
    videoUrl: safeVideoUrl,
    embedUrl: safeEmbedUrl,
    thumbnailUrl: safeThumbUrl,
  };
}

export function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Record<string, any> {
  const result: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val === undefined) {
      continue;
    }
    if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
      result[key] = sanitizeForFirestore(val);
    } else if (Array.isArray(val)) {
      result[key] = val.filter((item) => item !== undefined);
    } else {
      result[key] = val;
    }
  }
  return result;
}

/**
 * Inscrição em tempo real na coleção de vídeos do Firestore com resiliência offline
 */
export function subscribeToVideos(
  callback: (videos: VideoProject[]) => void,
  onError?: (error: Error) => void,
  onLegacyVideoIdsFound?: (legacyIds: string[]) => void
) {
  try {
    const videosRef = collection(db, VIDEOS_COLLECTION);
    const q = query(videosRef);
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snapshot) => {
        const list: VideoProject[] = [];
        const legacyIds: string[] = [];
        snapshot.forEach((docSnapshot) => {
          const data = docSnapshot.data() as VideoProject;
          const item: VideoProject = sanitizeVideoRecord({
            ...data,
            id: docSnapshot.id,
          });
          if (isVideoFrom2025OrNewer(item)) {
            list.push(item);
          } else {
            legacyIds.push(docSnapshot.id);
          }
        });
        if (legacyIds.length > 0 && onLegacyVideoIdsFound) {
          onLegacyVideoIdsFound(legacyIds);
        }
        if (list.length > 0 || snapshot.size > 0) {
          callback(list);
        } else {
          // Se o banco estiver completamente vazio, semeia os vídeos padrão e repassa imediatamente para a UI
          import('../data/defaultVideos').then(({ defaultVideos }) => {
            const validDefaults = defaultVideos.filter(isVideoFrom2025OrNewer).map(sanitizeVideoRecord);
            callback(validDefaults);
            const promises = validDefaults.map((video) => {
              const videoId = video.id;
              const videoRef = doc(db, VIDEOS_COLLECTION, videoId);
              const dataToSave = sanitizeForFirestore({
                ...video,
                id: videoId,
                updatedAt: new Date().toISOString(),
              });
              return setDoc(videoRef, dataToSave, { merge: true });
            });
            Promise.all(promises)
              .catch(() => {
                // Seed opcional em modo leitura/offline
              });
          }).catch(() => {});
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, VIDEOS_COLLECTION);
        const isOffline = 
          error.message?.includes('unavailable') || 
          error.message?.includes('offline') ||
          (error as any)?.code === 'unavailable';

        if (isOffline) {
          console.warn('Firestore operando em modo offline / cache local.');
        } else {
          console.warn('Aviso ao escutar Firestore vídeos:', error.message);
        }
        if (onError) onError(error);
      }
    );
  } catch (err: any) {
    handleFirestoreError(err, OperationType.LIST, VIDEOS_COLLECTION);
    console.warn('Falha ao registrar listener do Firestore, usando dados locais:', err);
    if (onError) onError(err);
    return () => {};
  }
}

/**
 * Salva ou atualiza um vídeo no Firestore
 */
export async function saveVideoToFirestore(video: VideoProject): Promise<void> {
  const sanitized = sanitizeVideoRecord(video);
  const videoId = sanitized.id || `vid-${Date.now()}`;
  const videoRef = doc(db, VIDEOS_COLLECTION, videoId);
  const dataToSave = sanitizeForFirestore({
    ...sanitized,
    id: videoId,
    updatedAt: new Date().toISOString(),
  });

  try {
    await setDoc(videoRef, dataToSave, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${VIDEOS_COLLECTION}/${videoId}`);
    throw error;
  }
}

/**
 * Exclui um vídeo do Firestore
 */
export async function deleteVideoFromFirestore(videoId: string): Promise<void> {
  const videoRef = doc(db, VIDEOS_COLLECTION, videoId);

  try {
    await deleteDoc(videoRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${VIDEOS_COLLECTION}/${videoId}`);
    throw error;
  }
}
