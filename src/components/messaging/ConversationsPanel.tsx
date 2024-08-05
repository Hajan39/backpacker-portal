import { ChatSharp, ShoppingCartOutlined, Work } from "@mui/icons-material";
import {
  Avatar,
  Badge,
  Box,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import React, { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useConversationContext } from "../../contexts/ConversationContext";

interface ConversationsPanelProps {
  onSelectConversation: (conversationId: string) => void;
  selectedConversationId: string | undefined;
}

const ConversationsPanel: React.FC<ConversationsPanelProps> = ({
  onSelectConversation,
  selectedConversationId,
}) => {
  const navigate = useNavigate();
  const { conversations } = useConversationContext();
  const [selectedTab, setSelectedTab] = useState<string>("chat");

  const filteredConversations = useMemo(
    () =>
      conversations.filter(
        (conversation) => conversation.category === selectedTab
      ),
    [conversations, selectedTab]
  );

  const changeConversation = useCallback(
    (conversationId: string) => {
      navigate("/messages/" + conversationId, { replace: true });
      onSelectConversation(conversationId);
    },
    [navigate, onSelectConversation]
  );

  return (
    <Box
      sx={{
        width: {
          md: "25%",
          sm: "100vw"
        }, borderRight: "1px solid #ddd", overflowY: "auto"
      }}
    >
      <Tabs
        variant="fullWidth"
        value={selectedTab}
        onChange={(_, value) => setSelectedTab(value)}
        aria-label="lab API tabs example"
      >
        <Tab icon={<ChatSharp />} value="chat" />
        <Tab icon={<ShoppingCartOutlined />} value="shop" />
        <Tab icon={<Work />} value="job" />
      </Tabs>
      <List>
        {conversations.length === 0 ? (
          <>
            <Paper

            >
              <ListItemText
                primary={"Žádné zprávy " + selectedTab}
                secondary="Začněte novou konverzaci"
              />
            </Paper>
          </>
        ) : null}
        {filteredConversations.map((conversation) => (
          <ListItemButton

            key={conversation.id}
            onClick={() => changeConversation(conversation.id)}
            selected={conversation.id === selectedConversationId}
          >
            <Badge badgeContent={conversation.unreadMessages} color="primary">
              <Avatar alt="Profile Picture" src="/path/to/profile.jpg" /> //TODO Change profile picture
            </Badge>
            <ListItemText
              primary={conversation.title}
              secondary={conversation.lastMessage}
            />
            <Typography variant="caption">
              {new Date(
                conversation.lastMessageTimestamp.toDate()
              ).toLocaleString()}
            </Typography>
          </ListItemButton>
        ))}
      </List>
    </Box>
  );
};

export default ConversationsPanel;
