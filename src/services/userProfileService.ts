import {
  Timestamp,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from "firebase/storage";
import { IUserProfile } from "../interfaces/IUserProfile";
import { db, storage } from "../settings/firebase";

const collectionRef = collection(db, "users");

const getSingleUserProfile = async (
  userId: string
): Promise<IUserProfile | undefined> => {
  try {
    const querySnapshot = await getDoc(doc(db, "users", userId));

    if (querySnapshot.exists()) {
      return querySnapshot.data() as IUserProfile;
    } else {
      console.log("No such document!");
      return undefined;
    }
  } catch (error) {
    console.error("Error fetching items:", error);
    return undefined;
  }
};
const getUserProfiles = async (
  currentUserId: string
): Promise<IUserProfile[]> => {
  try {
    const querySnapshot = await getDocs(
      query(
        collectionRef,
        where("showInDating", "==", true),
        where("userId", "!=", currentUserId)
      )
    );
    const items = querySnapshot.docs.map((doc) => {
      const data = doc.data() as IUserProfile;
      return { ...data, userId: doc.id };
    });
    return items;
  } catch (error) {
    console.error("Error fetching items:", error);
    return [];
  }
};

const createUserProfile = async (
  userId: string,
  newItem: Omit<IUserProfile, "userId" | "createdAt">
): Promise<void> => {
  try {
    await setDoc(doc(db, "users", userId), {
      ...newItem,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error adding item:", error);
  }
};

const updateUserProfile = async (
  userId: string,
  updatedItem: Partial<IUserProfile>
): Promise<void> => {
  const docRef = doc(db, "users", userId);

  try {
    await updateDoc(docRef, updatedItem);
  } catch (error) {
    console.error("Error adding item:", error);
  }
};

const deleteUserProfile = (itemId: string) =>
  updateUserProfile(itemId, {
    deleted: serverTimestamp() as Timestamp,
  });

const uploadProfilePicture = async (
  userId: string,
  file: File,
  oldUrl?: string
) => {
  const storageRef = ref(storage, `profilePictures/${userId}/${file.name}`);
  const uploadTask = uploadBytesResumable(storageRef, file);

  if (oldUrl && oldUrl.includes("firebase")) {
    const oldProfilePicRef = ref(storage, oldUrl);
    await deleteObject(oldProfilePicRef);
  }

  return new Promise<string>((resolve, reject) => {
    uploadTask.on(
      "state_changed",
      (item) => {
        console.log(
          item.state + ":" + item.bytesTransferred + "/" + item.totalBytes
        );
      },
      (error) => {
        console.error(error);
        reject(error);
      },
      async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        resolve(downloadURL);
      }
    );
  });
};

const uploadUserPictures = async (userId: string, files: File[]) => {
  const uploadPromises = files.map(async (file) => {
    const storageRef = ref(storage, `additionalPhotos/${userId}/${file.name}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    return new Promise<string>((resolve, reject) => {
      uploadTask.on(
        "state_changed",
        (item) => {
          console.log(
            file.name +
              " " +
              item.state +
              ":" +
              item.bytesTransferred +
              "/" +
              item.totalBytes
          );
        },
        (error) => {
          console.error(error);
          reject(error);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        }
      );
    });
  });

  const urls = await Promise.all(uploadPromises);
  return urls;
};

const handleDeleteAdditionalPhoto = async (photoUrl: string) => {
  const photoRef = ref(storage, photoUrl);
  return deleteObject(photoRef);
};

export {
  createUserProfile,
  deleteUserProfile,
  getSingleUserProfile,
  getUserProfiles,
  handleDeleteAdditionalPhoto,
  updateUserProfile,
  uploadProfilePicture,
  uploadUserPictures
};
