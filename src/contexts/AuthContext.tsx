import { User } from "firebase/auth";
import * as React from "react";
import { createContext, useContext, useEffect } from "react";
import { IUserProfile } from "../interfaces/IUserProfile";
import { getSingleUserProfile } from "../services/userProfileService";
import { auth } from "../settings/firebase";

export interface AuthContextProps {
  currentUser: User | null;
  userProfile: IUserProfile | undefined
}

export const AuthContext = createContext<AuthContextProps>(undefined!);

const AuthContextProvider: React.FunctionComponent<React.PropsWithChildren> = (
  props
) => {
  const [currentUser, setCurrentUser] = React.useState<User | null>(null);
  const [userProfile, setUserProfile] = React.useState<IUserProfile>();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user?.uid)
        getSingleUserProfile(user?.uid).then(setUserProfile)
      else {
        setUserProfile(undefined)
      }
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);




  return (
    <AuthContext.Provider value={{ currentUser, userProfile }}>
      {props.children}
    </AuthContext.Provider>
  );
};

export const useAuthContext = () => useContext(AuthContext);

export default AuthContextProvider;
