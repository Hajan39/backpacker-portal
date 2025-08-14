import type { User } from 'firebase/auth';
import {
    addDoc,
    collection,
    doc,
    getDoc,
    limit,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    setDoc,
    type Unsubscribe,
    updateDoc,
    where,
} from 'firebase/firestore';
import { db } from '../../settings/firebase';
import type {
    Conversation,
    CreateConversationData,
    CreateMessageData,
    Message,
} from '../../types/messages';
import {
    AuthorizationError,
    requireAuthentication,
} from '../../utils/auth-utils';

const COLLECTIONS = {
    CONVERSATIONS: 'conversations',
} as const;

export const MessagesService = {
    async getOrCreateConversation(
        data: CreateConversationData,
        currentUser: User | null
    ): Promise<Conversation> {
        requireAuthentication(currentUser);
        if (!currentUser) {
            throw new AuthorizationError('Authentication required');
        }

        // Ensure current user is included as a participant
        const participants = [...new Set([currentUser.uid, ...data.participantIds])].sort();
        const convsRef = collection(db, COLLECTIONS.CONVERSATIONS);
        // Deterministic key to identify conversation with same participants/topic/type
        const convKey = [
            data.type,
            data.topicRef?.type ?? '',
            data.topicRef?.id ?? '',
            participants.join('|'),
        ].join('#');
        // Use deterministic document id to eliminate index requirements and avoid duplicates
        const safeId = convKey.replace(/[^a-zA-Z0-9_-]/g, '_');
        const convDocRef = doc(convsRef, safeId);
        const existingSnap = await getDoc(convDocRef);
        const existing = existingSnap.exists()
            ? ({ id: existingSnap.id, ...(existingSnap.data() as Omit<Conversation, 'id'>) } as Conversation)
            : undefined;
        if (existing) {
            return existing;
        }

        const convData = {
            type: data.type,
            topicRef: data.topicRef ?? null,
            participantIds: participants,
            convKey,
            lastMessage: '',
            lastMessageAt: serverTimestamp(),
            unreadBy: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        } as unknown as Omit<
            Conversation,
            'id' | 'createdAt' | 'updatedAt' | 'lastMessageAt'
        > & {
            createdAt: unknown;
            updatedAt: unknown;
            lastMessageAt: unknown;
        };
        await setDoc(convDocRef, convData);
        return { id: convDocRef.id, ...(convData as Omit<Conversation, 'id'>) } as Conversation;
    },

    subscribeConversations(
        currentUser: User | null,
        onChange: (conversations: Conversation[]) => void
    ): Unsubscribe {
        requireAuthentication(currentUser);
        const convsRef = collection(db, COLLECTIONS.CONVERSATIONS);
        const q = query(
            convsRef,
            where('participantIds', 'array-contains', currentUser?.uid ?? ''),
            limit(50)
        );
        return onSnapshot(q, (snap) => {
            const list: Conversation[] = snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<Conversation, 'id'>),
            }));
            onChange(list);
        });
    },

    subscribeMessages(
        conversationId: string,
        onChange: (messages: Message[]) => void
    ): Unsubscribe {
        const msgsRef = collection(
            db,
            COLLECTIONS.CONVERSATIONS,
            conversationId,
            'messages'
        );
        const q = query(msgsRef, orderBy('createdAt', 'desc'), limit(50));
        return onSnapshot(q, (snap) => {
            const list: Message[] = snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<Message, 'id'>),
            }));
            onChange(list.reverse());
        });
    },

    async sendMessage(
        conversationId: string,
        data: CreateMessageData,
        currentUser: User | null
    ): Promise<void> {
        requireAuthentication(currentUser);
        if (!currentUser) {
            throw new AuthorizationError('Authentication required');
        }
        const msgsRef = collection(
            db,
            COLLECTIONS.CONVERSATIONS,
            conversationId,
            'messages'
        );
        await addDoc(msgsRef, {
            senderId: currentUser.uid,
            text: data.text,
            attachments: [],
            createdAt: serverTimestamp(),
        });
        const convRef = doc(db, COLLECTIONS.CONVERSATIONS, conversationId);
        await updateDoc(convRef, {
            lastMessage: data.text,
            lastMessageSenderId: currentUser.uid,
            lastMessageAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            // unreadBy to be handled on client context (or via cloud functions later)
        });
    },

    markAsRead(
        _conversationId: string,
        _currentUser: User | null
    ): void {
        // No-op to avoid extra writes; can be handled via Cloud Functions later
        return;
    },
};
