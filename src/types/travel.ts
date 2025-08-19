import type { Timestamp } from 'firebase/firestore';

export interface TravelPlan {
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
}

export interface CreateTravelPlanData {
  title: string;
  startDate?: string;
  endDate?: string;
  destinations?: string[];
  notes?: string;
  visibility?: 'PRIVATE' | 'PUBLIC';
  participantIds?: string[];
  itinerary?: TravelItineraryItem[];
}

export interface UpdateTravelPlanData extends Partial<CreateTravelPlanData> {}

export interface TravelItineraryItem {
  id: string;
  date?: string; // ISO date
  title: string;
  note?: string;
  location?: string;
}
