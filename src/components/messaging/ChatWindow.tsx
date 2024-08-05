import { Box, Button, Paper, TextField, Typography } from "@mui/material";
import React, { useState } from "react";
import { useAuthContext } from "../../contexts/AuthContext";
import { useConversationContext } from "../../contexts/ConversationContext";
import { IMessage } from "../../interfaces/IConversation";

interface ChatWindowProps {
  conversationId: string;
}

const ChatWindow: React.FC<ChatWindowProps> = ({ conversationId }) => {
  const { currentUser: user } = useAuthContext();
  const { addMessage } = useConversationContext();
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");

  const handleSendMessage = async () => {
    if (newMessage.trim() === "") return;

    addMessage(newMessage, conversationId);
    setNewMessage("");
  };

  return (
    <Box sx={{ width: "75%", padding: 2 }}>
      <Typography variant="h4" gutterBottom>
        Konverzace
      </Typography>
      <Box sx={{ height: "70vh", overflowY: "auto" }}>
        {messages.map((msg) => (
          <Paper key={msg.id} sx={{ margin: 1, padding: 1 }}>
            <Typography variant="body1">
              {msg.senderId === user?.uid ? "Vy" : "Partner"}: {msg.content}
              {msg.senderId === user?.uid && msg.read && (
                <Typography variant="caption" color="textSecondary">
                  {" "}
                  (Přečteno {msg.readAt?.toDate().toLocaleString()})
                </Typography>
              )}
            </Typography>
          </Paper>
        ))}
      </Box>
      <TextField
        label="Vaše zpráva"
        value={newMessage}
        onChange={(e) => setNewMessage(e.target.value)}
        fullWidth
        multiline
      />
      <Button variant="contained" color="primary" onClick={handleSendMessage}>
        Odeslat
      </Button>
    </Box>
  );
};

export default ChatWindow;
