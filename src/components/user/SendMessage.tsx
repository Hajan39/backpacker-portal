import { Box, Button, TextField } from "@mui/material";
import { Timestamp, addDoc, collection } from "firebase/firestore";
import React, { useState } from "react";
import { useAuthContext } from "../../contexts/AuthContext";
import { db } from "../../settings/firebase";

interface SendMessageProps {
  receiverId: string;
}

const SendMessage: React.FC<SendMessageProps> = ({ receiverId }) => {
  const [message, setMessage] = useState("");
  const { currentUser } = useAuthContext();

  const handleSendMessage = async () => {
    if (message.trim() === "") return;

    await addDoc(collection(db, "messages"), {
      senderId: currentUser?.uid,
      receiverId,
      content: message,
      timestamp: Timestamp.fromDate(new Date()),
      read: false,
    });

    setMessage("");
  };

  return (
    <Box>
      <TextField
        label="Vaše zpráva"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        fullWidth
        multiline
      />
      <Button variant="contained" color="primary" onClick={handleSendMessage}>
        Odeslat
      </Button>
    </Box>
  );
};

export default SendMessage;
