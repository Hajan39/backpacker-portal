/** Places outdoors as `api/_outdoors.ts` sends them. */
export type OutdoorKind =
  | "tent"
  | "vehicle"
  | "shelter"
  | "hut"
  | "hostel"
  | "water"
  | "shower"
  | "toilets";
export type OutdoorPlace = {
  /** n, w or r and the number of the object in OpenStreetMap. */
  id: string;
  kind: OutdoorKind;
  lat: number;
  lng: number;
  name?: string;
  /** Its own pages, where they say what it costs and when it is open. */
  website?: string;
  /** Only what somebody wrote down. Missing means not known. */
  fee?: boolean;
  water?: boolean;
  shower?: boolean;
  toilets?: boolean;
  /** A campsite that takes cars or vans as well. */
  vehicle?: boolean;
};
export type OutdoorAnswer = {
  places: OutdoorPlace[];
  /** There are more in this square than were sent. */
  more: boolean;
};

/** A shorter note says too little for a search result of its own. */
export const NOTE_WORTH_FINDING = 100;
