import firebase from "firebase/compat/app";

export interface IMarketProduct {
  itemId: string; // Unique identifier for the item
  ownerId: string; // UID of the user who owns the item
  title: string; // Title of the item
  description: string; // Detailed description of the item
  price: number; // Price of the item
  imageUrl?: string; // Optional: URL to the item's image
  category: string; // Category of the item (e.g., car, gear)
  status: "available" | "sold"; // Status of the item
  createdAt: firebase.firestore.Timestamp; // Timestamp of item listing
  deleted: firebase.firestore.Timestamp | undefined | null; // Timestamp
}
