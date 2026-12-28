export interface TripIdentity {
  trip_id: string;
  baseTripId?: string;
}

// Real GTFS IDs can also end in _freq_0. Only generated runs have a baseTripId.
export const getBaseTripId = (trip: TripIdentity): string =>
  trip.baseTripId ?? trip.trip_id;

export const getBaseTripIds = (trips: TripIdentity[]): string[] =>
  Array.from(new Set(trips.map(getBaseTripId)));
