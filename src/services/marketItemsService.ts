import firebase from "firebase/compat/app";
import {
  Timestamp,
  addDoc,
  collection,
  doc,
  getDocs,
  updateDoc,
} from "firebase/firestore";
import { IMarketProduct } from "../interfaces/IMarketProduct";
import { db } from "../settings/firebase";

const collectionRef = collection(db, "marketItems");

const getMarketProducts = async (): Promise<IMarketProduct[]> => {
  try {
    const querySnapshot = await getDocs(collectionRef);
    const items = querySnapshot.docs.map((doc) => {
      const data = doc.data() as IMarketProduct;
      return { ...data, itemId: doc.id };
    });
    return items;
  } catch (error) {
    console.error("Error fetching items:", error);
    return [];
  }
};

const addMarketProduct = async (
  newItem: Omit<IMarketProduct, "itemId" | "createdAt">
): Promise<void> => {
  try {
    await addDoc(collectionRef, {
      ...newItem,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.error("Error adding item:", error);
  }
};

const updateMarketProduct = async (
  itemId: string,
  updatedItem: Partial<IMarketProduct>
): Promise<void> => {
  const docRef = doc(db, "itemId", itemId);

  try {
    await updateDoc(docRef, { updatedItem });
  } catch (error) {
    console.error("Error adding item:", error);
  }
};

const deleteMarketProduct = (itemId: string) =>
  updateMarketProduct(itemId, {
    deleted: firebase.firestore.FieldValue.serverTimestamp() as Timestamp,
  });

export {
  addMarketProduct,
  deleteMarketProduct,
  getMarketProducts,
  updateMarketProduct,
};
