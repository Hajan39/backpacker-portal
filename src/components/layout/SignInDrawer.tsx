import { Close, Google, LockOutlined } from "@mui/icons-material";
import {
  Avatar,
  Box,
  Button,
  Checkbox,
  Divider,
  Drawer,
  FormControlLabel,
  Grid,
  IconButton,
  Link,
  TextField,
  Typography,
} from "@mui/material";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  signInWithEmailAndPassword,
  signInWithPopup
} from "firebase/auth";
import { Timestamp } from "firebase/firestore";
import * as React from "react";
import { useState } from "react";
import { IUserProfile } from "../../interfaces/IUserProfile";
import {
  createUserProfile,
  updateUserProfile,
} from "../../services/userProfileService";
import { auth } from "../../settings/firebase";
import Copyright from "../common/Copyright";

export interface SignInDrawerProps {
  open: boolean;
  onClose: () => void;
}

const SignInDrawer: React.FunctionComponent<SignInDrawerProps> = ({
  open,
  onClose,
}) => {
  const [signUp, setSignUp] = useState<boolean>(false);




  const handleSubmitSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const formDataItems = {
      email: data.get("email")?.toString(),
      password: data.get("password")?.toString(),
    };

    if (formDataItems.email && formDataItems.password) {
      if (signUp) {
        const result = await createUserWithEmailAndPassword(auth, formDataItems.email, formDataItems.password)
          .catch((error) => {
            const errorCode = error.code;
            const errorMessage = error.message;

            console.log(errorCode, errorMessage);
          });

        if (result) {
          const userData: Omit<IUserProfile, "userId" | "createdAt"> = {
            email: formDataItems.email,
            displayName: "",
            updatedAt: Timestamp.fromDate(new Date()),
            lastLogin: Timestamp.fromDate(new Date()),
          };
          await createUserProfile(result.user.uid, userData);
          onClose();
        }

      } else {
        signInWithEmailAndPassword(
          auth,
          formDataItems.email,
          formDataItems.password
        ).then(async (result) => {
          await updateUserProfile(result.user.uid, {
            lastLogin: Timestamp.fromDate(new Date()),
          });
          onClose();
        });
      }
    }
  };

  const handleLogin = React.useCallback(() => {
    // (selectedProvider: "google" | "facebook" | "apple") => {
    //  TODO - more providers
    //  const provider =
    //     selectedProvider == "google"
    //       ? new GoogleAuthProvider()
    //       : selectedProvider == "facebook"
    //       ? new FacebookAuthProvider()
    //       : selectedProvider == "apple"
    //       ? new OAuthProvider("apple.com")
    //       : null;
    const provider = new GoogleAuthProvider();
    if (provider)
      // Google Sign-provider
      signInWithPopup(auth, provider)
        .then(async (result) => {
          const additionalInfo = getAdditionalUserInfo(result);
          if (additionalInfo?.isNewUser) {
            const userData = {
              email: result.user.email || "",
              displayName: result.user.displayName || "",
              photos: [],
              profilePic: result.user.photoURL || "",
              createdAt: Timestamp.fromDate(new Date()),
              updatedAt: Timestamp.fromDate(new Date()),
              lastLogin: Timestamp.fromDate(new Date()),
              ownedItems: [], // References to owned items
              listedItems: [], // References to listed items
            };
            await createUserProfile(result.user.uid, userData);
            onClose();
          } else {
            await updateUserProfile(result.user.uid, {
              lastLogin: Timestamp.fromDate(new Date()),
            });
            onClose();
          }
        })
        .catch((error) => {
          // Handle errors
          console.error("Login error:", error.message);
        });
  }, [onClose]);

  const resetPassword = () => {

  }

  return (
    <Drawer anchor={"right"} open={open} onClose={onClose}>
      <IconButton
        style={{ position: "absolute", top: 20, right: 20 }}
        onClick={onClose}
      >
        <Close />
      </IconButton>
      <Grid item xs={12} sm={8} md={5}>
        <Box
          sx={{
            py: 8,
            mx: 4,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            minHeight: "60vh",
          }}
        >
          <Avatar sx={{ m: 1 }} src="/favicon.png">
            <LockOutlined />
          </Avatar>
          <Typography component="h1" variant="h5">
            {signUp ? "Register" : "Sign in"}
          </Typography>
          <Box
            component="form"
            noValidate
            onSubmit={handleSubmitSignIn}
            sx={{ mt: 1 }}
          >
            <TextField
              margin="normal"
              required
              fullWidth
              id="email"
              label="Email Address"
              type="email"
              name="email"
              autoComplete="email"
              autoFocus
            />
            <TextField
              margin="normal"
              required
              fullWidth
              name="password"
              label="Password"
              type="password"
              id="password"
              autoComplete="current-password"
            />
            <FormControlLabel
              control={<Checkbox value="remember" color="primary" />}
              label="Remember me"
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ mt: 3, mb: 2 }}
            >
              {signUp ? "Register" : "Sign in"}
            </Button>
            <Grid container sx={{ mb: 2 }}>
              <Grid item xs>
                <Link component="button" variant="body2" onClick={resetPassword}>
                  Forgot password?
                </Link>
              </Grid>
              <Grid item>
                <Link component="button"
                  variant="body2"
                  onClick={() => setSignUp(prev => !prev)}>
                  {signUp ? "Already have an account? Sign In" : "Don't have an account? Sign Up"}
                </Link>
              </Grid>
            </Grid>
            <Divider />
            <Button
              fullWidth
              variant="contained"
              sx={{ mt: 2, mb: 1 }}
              startIcon={<Google />}
              //   onClick={() => handleLogin("google")}
              onClick={handleLogin}
            >
              Login with Google
            </Button>
            {/* <Button
              fullWidth
              variant="contained"
              sx={{ mt: 1, mb: 1 }}
              startIcon={<Facebook />}
              onClick={handleLogin}
              //   onClick={() => handleLogin("facebook")}
            >
              Login with Facebook
            </Button>
            <Button
              fullWidth
              variant="contained"
              sx={{ mt: 1, mb: 1 }}
              startIcon={<Apple />}
              onClick={handleLogin}
              //   onClick={() => handleLogin("apple")}
            >
              Login with Apple
            </Button> */}
          </Box>
        </Box>
        <Copyright sx={{ mt: 5, mb: 2 }} />
      </Grid>
    </Drawer>
  );
};

export default SignInDrawer;
