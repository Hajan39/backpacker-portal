import { Box } from "@mui/material";
import React, { useState } from "react";
import { useParams } from "react-router-dom";
import ChatWindow from "../components/messaging/ChatWindow";
import ConversationsPanel from "../components/messaging/ConversationsPanel";

const MessagesPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | undefined
  >(id);

  return (
    <Box sx={{ display: "flex", height: "100vh" }}>
      <ConversationsPanel
        onSelectConversation={setSelectedConversationId}
        selectedConversationId={selectedConversationId}
      />
      {selectedConversationId && (
        <ChatWindow conversationId={selectedConversationId} />
      )}
    </Box>
  );
};

export default MessagesPage;
