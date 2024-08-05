import {
  AccountCircle,
  Backpack,
  Logout,
  Mail,
  People,
  Person,
  Settings,
  ShoppingCart,
  Work
} from "@mui/icons-material";
import { Badge, BottomNavigation, BottomNavigationAction, ListItemIcon, ListItemText } from "@mui/material";
import AppBar from "@mui/material/AppBar";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Toolbar from "@mui/material/Toolbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import * as React from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../contexts/AuthContext";
import { useConversationContext } from "../../contexts/ConversationContext";
import { auth } from "../../settings/firebase";
import SignInDrawer from "./SignInDrawer";

const pages = ["Market", "Seznamka", "Jobs"];
const bottomPages = ["Market", "Seznamka", "Jobs", "Nastavení"];

function ResponsiveAppBar() {
  const navigate = useNavigate();
  const { totalUnreadMessages } = useConversationContext();
  const { currentUser, userProfile } = useAuthContext();
  const [open, setOpen] = useState<boolean>(false);

  const [anchorElUser, setAnchorElUser] = useState<null | HTMLElement>(null);

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorElUser(event.currentTarget);
  };

  const handleCloseUserMenu:
    | React.MouseEventHandler<HTMLLIElement>
    | undefined = (e) => {
      switch (e.currentTarget.title) {
        case "Logout":
          auth.signOut();
          break;
        case "Profile":
          navigate("/my-profile");
          break;

        default:
          break;
      }

      setAnchorElUser(null);
    };

  return (
    <AppBar position="static" style={{ width: "100vw", maxWidth: 1280 }}>
      <Container maxWidth="xl">
        <Toolbar disableGutters>
          <Avatar
            component="a"
            href="/"
            variant="square"
            sx={{
              display: { xs: "none", md: "flex" },
              mr: 1,
              width: 24,
              height: 24,
            }}

            src="/favicon-white.png"
          >
            <Backpack />
          </Avatar>

          <Typography
            variant="h6"
            noWrap
            component="a"
            href="/"
            sx={{
              mr: 2,
              display: { xs: "none", md: "flex" },

              fontWeight: 700,
              letterSpacing: ".3rem",
              color: "inherit",
              textDecoration: "none",
            }}
          >
            BACKPACKER PORTAL
          </Typography>

          <Box sx={{ flexGrow: 1, display: { xs: "flex", md: "none" } }}>
            <Avatar
              component="a"
              href="/"
              variant="square"
              sx={{
                width: 24,
                height: 24,
              }}
              src="/favicon-white.png"
            >
              <Backpack />
            </Avatar>
          </Box>
          {/* <Backpack sx={{ display: { xs: "flex", md: "none" }, mr: 1 }} /> */}
          <Box sx={{ flexGrow: 1, display: { xs: "none", sm: "flex" } }}>
            {pages.map((page) => (
              <Button
                key={page}
                href={"/" + page.toLocaleLowerCase()}
                sx={{ my: 2, color: "white", display: "block" }}
              >
                {page}
              </Button>
            ))}
          </Box>

          <Box sx={{ flexGrow: 0, flexWrap: "nowrap" }}>
            {/* <IconButton sx={{ mr: 2 }} size="large" color="inherit">
              <Badge badgeContent={17} color="error">
                <Notifications sx={{ p: 0 }} />
              </Badge>
            </IconButton> */}
            <Tooltip title="Login">
              {currentUser ? (
                <React.Fragment>
                  <IconButton size="large" color="inherit" href="/messages">
                    <Badge badgeContent={totalUnreadMessages} color="error">
                      <Mail sx={{ p: 0 }} />
                    </Badge>
                  </IconButton>
                  <IconButton onClick={handleOpenUserMenu}>
                    {userProfile?.profilePictureUrl ?
                      <Avatar
                        alt={currentUser.displayName || "User"}
                        src={userProfile?.profilePictureUrl}
                      /> : <Avatar>{(userProfile?.displayName || userProfile?.email || currentUser?.email || "U").split(' ')[0][0].toUpperCase()}</Avatar>}
                  </IconButton>
                </React.Fragment>
              ) : (
                <IconButton onClick={() => setOpen(true)}>
                  <AccountCircle sx={{ p: 0 }} />
                </IconButton>
              )}
            </Tooltip>
            <Menu
              sx={{ mt: "45px" }}
              id="menu-appbar"
              anchorEl={anchorElUser}
              anchorOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
              keepMounted
              transformOrigin={{
                vertical: "top",
                horizontal: "right",
              }}
              open={Boolean(anchorElUser)}
              onClose={handleCloseUserMenu}
            >
              <MenuItem
                title="Profile"
                onClick={handleCloseUserMenu}>
                <ListItemIcon>
                  <Person fontSize="small" />
                </ListItemIcon>
                <ListItemText>Profile</ListItemText>
              </MenuItem>
              <MenuItem
                title="Logout"
                onClick={handleCloseUserMenu}>
                <ListItemIcon>
                  <Logout fontSize="small" />
                </ListItemIcon>
                <ListItemText>Logout</ListItemText>
              </MenuItem>

            </Menu>
          </Box>
        </Toolbar>
      </Container>
      <BottomNavigation
        sx={{
          zIndex: 100,
          display: { xs: "flex", sm: "none" },
          position: "fixed",
          bottom: "0",
          right: "0",
          width: "100vw",
        }}
        showLabels
        value={"how"}
        onChange={(event, newValue) => {
          console.log(bottomPages[newValue]);
        }}
      >
        <BottomNavigationAction href="/market" label="Market" icon={<ShoppingCart />} />
        <BottomNavigationAction
          href="/seznamka"
          label="Seznamka"
          icon={<People />}
        />
        <BottomNavigationAction href="/jobs" label="Jobs" icon={<Work />} />
        <BottomNavigationAction label="Nastavení" icon={<Settings />} />
      </BottomNavigation>
      <SignInDrawer open={open} onClose={() => setOpen(false)} />
    </AppBar>
  );
}
export default ResponsiveAppBar;
