import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import * as React from "react";
import { createContext, useCallback, useContext, useEffect } from "react";
import { IConversation } from "../interfaces/IConversation";
import { db } from "../settings/firebase";
import { useAuthContext } from "./AuthContext";

export interface ConversationContextProps {
  conversations: IConversation[];
  totalUnreadMessages: number;
  addMessage: (message: string, conversationId: string) => void;
  startNewConversation: (conversation: IConversation) => void;
}

export const ConversationContext = createContext<ConversationContextProps>(
  undefined!
);

const ConversationContextProvider: React.FunctionComponent<
  React.PropsWithChildren
> = (props) => {
  const { currentUser } = useAuthContext();
  const [conversations, setConversations] = React.useState<IConversation[]>([]);

  useEffect(() => {
    if (currentUser) {
      const q = query(
        collection(db, "conversations"),
        where("participants", "array-contains", currentUser.uid),
        orderBy("lastMessageTimestamp", "desc")
      );

      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const convs: IConversation[] = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data() as IConversation;
          const unreadMessages = querySnapshot.docs.reduce(
            (count, messageDoc) => {
              const messageData = messageDoc.data();
              return messageData.receiverId === currentUser.uid &&
                !messageData.read
                ? count + 1
                : count;
            },
            0
          );

          convs.push({
            id: doc.id,
            category: data.category,
            participants: data.participants,
            title: data.title,
            createdAt: data.createdAt,
            lastMessage: data.lastMessage,
            lastMessageTimestamp: data.lastMessageTimestamp,
            unreadMessages,
          });
        });
        setConversations(convs);
      });

      return () => unsubscribe();
    }
  }, [currentUser]);

  const totalUnreadMessages = React.useMemo(
    () =>
      conversations.reduce(
        (total, next) => total + (next.unreadMessages || 0) || 0,
        0
      ),
    [conversations]
  );

  const addMessage = useCallback(
    async (newMessage: string, conversationId: string) => {
      if (newMessage.trim() === "") return;

      await addDoc(
        collection(db, "conversations", conversationId, "messages"),
        {
          senderId: currentUser?.uid,
          content: newMessage,
          timestamp: Timestamp.fromDate(new Date()),
          read: false,
        }
      );
    },
    [currentUser?.uid]
  );

  const startNewConversation = useCallback(
    async (conversations: IConversation) => {
      await addDoc(collection(db, "conversations"), conversations);
    },
    []
  );

  return (
    <ConversationContext.Provider
      value={{
        conversations,
        totalUnreadMessages,
        addMessage,
        startNewConversation,
      }}
    >
      {props.children}
    </ConversationContext.Provider>
  );
};

export const useConversationContext = () => useContext(ConversationContext);

export default ConversationContextProvider;
