import firebase from "firebase/compat/app";

export interface IUserProfile {
  userId?: string; // UID from Firebase Auth
  email: string; // User's email address
  displayName: string; // Optional: User's display name
  gender?: string;
  age?: string;
  location?: string;
  interests?: string[];
  description?: string;
  photos?: string[];
  bio?: string;
  showInDating?: boolean;
  countriesVisited?: string[];
  countriesToVisit?: string[];
  languages?: string[];
  profilePictureUrl?: string; // Optional: URL to the user's profile picture
  createdAt: firebase.firestore.Timestamp; // Timestamp of account creation
  updatedAt?: firebase.firestore.Timestamp; // Timestamp of account creation
  deleted?: firebase.firestore.Timestamp; // Timestamp of account creation
  lastLogin?: firebase.firestore.Timestamp; // Timestamp of account creation
  ownedItems?: firebase.firestore.DocumentReference[]; // References to owned items
  listedItems?: firebase.firestore.DocumentReference[]; // References to listed items
}
