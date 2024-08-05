import { Box, Paper, Typography } from "@mui/material";
import {
  Timestamp,
  collection,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import React, { useEffect, useState } from "react";
import { useAuthContext } from "../../contexts/AuthContext";
import { db } from "../../settings/firebase";

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: Timestamp;
  read: boolean;
  readAt?: Timestamp;
}

interface MessagesProps {
  chatUserId: string;
}

const Messages: React.FC<MessagesProps> = ({ chatUserId }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const { currentUser } = useAuthContext();

  useEffect(() => {
    const q = query(
      collection(db, "messages"),
      where("senderId", "in", [currentUser?.uid, chatUserId]),
      where("receiverId", "in", [currentUser?.uid, chatUserId]),
      orderBy("timestamp", "asc")
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const msgs: Message[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data() as Message;
        if (data.receiverId === currentUser?.uid && !data.read) {
          updateDoc(doc.ref, { read: true, readAt: new Date() });
        }
        msgs.push({ ...data, id: doc.id });
      });
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [currentUser?.uid, chatUserId]);

  return (
    <Box>
      {messages.map((msg) => (
        <Paper key={msg.id} sx={{ margin: 1, padding: 1 }}>
          <Typography variant="body1">
            {msg.senderId === currentUser?.uid ? "Vy" : "Partner"}:{" "}
            {msg.content}
            {msg.senderId === currentUser?.uid && msg.read && (
              <Typography variant="caption" color="textSecondary">
                {" "}
                (Přečteno {msg.readAt?.toDate().toLocaleString()})
              </Typography>
            )}
          </Typography>
        </Paper>
      ))}
    </Box>
  );
};

export default Messages;
