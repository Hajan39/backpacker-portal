import type { Timestamp } from 'firebase/firestore';

export type TravelPlan = {
  id: string;
  ownerId: string;
  title: string;
  startDate?: string; // ISO date (YYYY-MM-DD)
  endDate?: string; // ISO date (YYYY-MM-DD)
  destinations: string[];
  notes?: string;
  visibility?: 'PRIVATE' | 'PUBLIC';
  participantIds?: string[]; // invited companions (uids)
  itinerary?: TravelItineraryItem[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
};

export type CreateTravelPlanData = {
  title: string;
  startDate?: string;
  endDate?: string;
  destinations?: string[];
  notes?: string;
  visibility?: 'PRIVATE' | 'PUBLIC';
  participantIds?: string[];
  itinerary?: TravelItineraryItem[];
};

export interface UpdateTravelPlanData extends Partial<CreateTravelPlanData> {}

export type TravelItineraryItem = {
  id: string;
  date?: string; // ISO date
  title: string;
  note?: string;
  location?: string;
};
