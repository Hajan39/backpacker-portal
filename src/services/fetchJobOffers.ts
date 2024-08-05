import { collection, getDocs, limit, orderBy, query, startAfter } from "firebase/firestore";
import { db } from "../settings/firebase";

const fetchJobOffers = async (lastVisible: any, itemsPerPage: number) => {
  let q;
  if (lastVisible) {
    q = query(
      collection(db, "jobOffers"),
      orderBy("createdAt", "desc"),
      startAfter(lastVisible),
      limit(itemsPerPage)
    );
  } else {
    q = query(collection(db, "jobOffers"), orderBy("createdAt", "desc"), limit(itemsPerPage));
  }

  const querySnapshot = await getDocs(q);
  const jobOffers: any[] = [];
  querySnapshot.forEach((doc) => {
    jobOffers.push({ id: doc.id, ...doc.data() });
  });

  const lastDoc = querySnapshot.docs[querySnapshot.docs.length - 1];

  return { jobOffers, lastDoc };
};

export default fetchJobOffers;