import {
  clone,
  find,
  first,
  groupBy,
  last,
  omit,
  sortBy,
  zipObject,
} from 'lodash-es';
import moment from 'moment';
import type * as Gtfs from 'gtfs';
import type { Row } from '../types/gtfs.js';

import {
  fromGTFSTime,
  calendarToCalendarCode,
  secondsAfterMidnight,
  updateTimeByOffset,
} from './time-utils.js';
import { isTimepoint } from './utils.js';

import type {
  Config,
  FormattedStop,
  FormattedStopTime,
  FormattedTrip,
} from '../types/index.ts';

interface SymbolTimetable {
  noPickupSymbol?: string | null;
  noPickupSymbolUsed?: boolean;
  requestPickupSymbol?: string | null;
  requestPickupSymbolUsed?: boolean;
  noDropoffSymbol?: string | null;
  noDropoffSymbolUsed?: boolean;
  requestDropoffSymbol?: string | null;
  requestDropoffSymbolUsed?: boolean;
  interpolatedStopSymbol?: string | null;
  interpolatedStopSymbolUsed?: boolean;
  noServiceSymbol?: string | null;
  noServiceSymbolUsed?: boolean;
}

interface StopsFormattingTimetable extends SymbolTimetable {
  orderedTrips: FormattedTrip[];
  stops: FormattedStop[];
  orientation?: string | null;
}

interface TimetableLabelTimetable {
  timetable_label?: string | null;
  routes?: Row<Gtfs.Routes>[];
  stops?: { stop_name: string | null }[];
  direction_name?: string | null;
}

/*
 * Replace all instances in a string with items from an object.
 */
function replaceAll(string: string, mapObject: Record<string, string>) {
  const re = new RegExp(Object.keys(mapObject).join('|'), 'gi');
  return string.replace(re, (matched) => mapObject[matched]);
}

/*
 * Determine if value is null or empty string.
 */
export function isNullOrEmpty(value: unknown) {
  return value === null || value === '';
}

/*
 * Format a date for display.
 */
export function formatDate(
  date: Row<Gtfs.CalendarDates>,
  dateFormat: string | undefined,
) {
  if (date.holiday_name) {
    return date.holiday_name;
  }

  return moment(date.date, 'YYYYMMDD').format(dateFormat);
}

/*
 * Convert time to seconds.
 */
export function timeToSeconds(time: string | null) {
  return moment.duration(time).asSeconds();
}

/*
 * Format a single stoptime.
 */
function formatStopTime(
  stoptime: FormattedStopTime,
  timetable: SymbolTimetable,
  config: Config,
) {
  stoptime.classes = [];

  if (stoptime.type === 'arrival' && stoptime.arrival_time) {
    const arrivalTime = fromGTFSTime(stoptime.arrival_time);
    stoptime.formatted_time = arrivalTime.format(config.timeFormat);
    stoptime.classes.push(arrivalTime.format('a'));
  } else if (stoptime.type === 'departure' && stoptime.departure_time) {
    const departureTime = fromGTFSTime(stoptime.departure_time);
    stoptime.formatted_time = departureTime.format(config.timeFormat);
    stoptime.classes.push(departureTime.format('a'));
  }

  if (stoptime.pickup_type === 1) {
    stoptime.noPickup = true;
    stoptime.classes.push('no-pickup');
    if (timetable.noPickupSymbol !== null) {
      timetable.noPickupSymbolUsed = true;
    }
  } else if (stoptime.pickup_type === 2 || stoptime.pickup_type === 3) {
    stoptime.requestPickup = true;
    stoptime.classes.push('request-pickup');
    if (timetable.requestPickupSymbol !== null) {
      timetable.requestPickupSymbolUsed = true;
    }
  }

  if (stoptime.drop_off_type === 1) {
    stoptime.noDropoff = true;
    stoptime.classes.push('no-drop-off');
    if (timetable.noDropoffSymbol !== null) {
      timetable.noDropoffSymbolUsed = true;
    }
  } else if (stoptime.drop_off_type === 2 || stoptime.drop_off_type === 3) {
    stoptime.requestDropoff = true;
    stoptime.classes.push('request-drop-off');
    if (timetable.requestDropoffSymbol !== null) {
      timetable.requestDropoffSymbolUsed = true;
    }
  }

  if (stoptime.timepoint === 0 || stoptime.departure_time === '') {
    stoptime.interpolated = true;
    stoptime.classes.push('interpolated');
    if (timetable.interpolatedStopSymbol !== null) {
      timetable.interpolatedStopSymbolUsed = true;
    }
  }

  if (
    stoptime.timepoint === null &&
    stoptime.departure_time === null &&
    stoptime.stop_sequence === null
  ) {
    stoptime.skipped = true;
    stoptime.classes.push('skipped');
    if (timetable.noServiceSymbol !== null) {
      timetable.noServiceSymbolUsed = true;
    }
  }

  if (stoptime.timepoint === 1) {
    stoptime.classes.push('timepoint');
  }

  return stoptime;
}

/*
 * Find hourly times for each stop for hourly schedules.
 */
function filterHourlyTimes(stops: FormattedStop[], trips: FormattedTrip[]) {
  // Short-turn trips can start after the first timetable stop.
  const starts = trips.flatMap((trip, index) => {
    const firstTimedStop = trip.stoptimes.find(
      (stoptime) => stoptime.arrival_time || stoptime.departure_time,
    );
    const time =
      firstTimedStop?.type === 'departure'
        ? firstTimedStop.departure_time
        : firstTimedStop?.arrival_time || firstTimedStop?.departure_time;
    if (!time) {
      return [];
    }
    return [{ index, seconds: secondsAfterMidnight(time) }];
  });
  const earliest = starts.reduce(
    (min, start) => Math.min(min, start.seconds),
    Infinity,
  );
  const firstHour = sortBy(
    starts.filter((start) => start.seconds < earliest + 3600),
    (start) => Math.floor(start.seconds / 60) % 60,
  );

  for (const stop of stops) {
    stop.hourlyTimes = firstHour.flatMap(({ index }) => {
      const stoptime = stop.trips[index];
      const time =
        stoptime.type === 'departure'
          ? stoptime.departure_time
          : stoptime.arrival_time;
      if (!time) {
        return [];
      }
      return [fromGTFSTime(time).format(':mm')];
    });
  }
  return stops;
}

interface WeekdayFlags {
  monday?: number | null;
  tuesday?: number | null;
  wednesday?: number | null;
  thursday?: number | null;
  friday?: number | null;
  saturday?: number | null;
  sunday?: number | null;
}

/*
 * Format a calendar's list of days for display using abbreviated day names.
 */
const days = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const;
export function formatDays(
  calendar: WeekdayFlags | null | undefined,
  config: Config,
) {
  const daysShort = config.daysShortStrings ?? [];
  let daysInARow = 0;
  let dayString = '';

  if (!calendar) {
    return '';
  }

  for (let i = 0; i <= 6; i += 1) {
    const currentDayOperating = calendar[days[i]] === 1;
    const previousDayOperating = i > 0 ? calendar[days[i - 1]] === 1 : false;
    const nextDayOperating = i < 6 ? calendar[days[i + 1]] === 1 : false;

    if (currentDayOperating) {
      if (dayString.length > 0) {
        if (!previousDayOperating) {
          dayString += ', ';
        } else if (daysInARow === 1) {
          dayString += '-';
        }
      }

      daysInARow += 1;

      if (
        dayString.length === 0 ||
        !nextDayOperating ||
        i === 6 ||
        !previousDayOperating
      ) {
        dayString += daysShort[i];
      }
    } else {
      daysInARow = 0;
    }
  }

  if (dayString.length === 0) {
    dayString = config.noRegularServiceDaysText ?? '';
  }

  return dayString;
}

/*
 * Format a list of days for display using full names of days.
 */
export function formatDaysLong(dayList: string, config: Config) {
  const mapObject = zipObject(
    config.daysShortStrings ?? [],
    config.daysStrings ?? [],
  );

  return replaceAll(dayList, mapObject);
}

/*
 * Format a frequency.
 */
export function formatFrequency(
  frequency: Row<Gtfs.Frequencies> & {
    start_formatted_time?: string;
    end_formatted_time?: string;
    headway_min?: number;
  },
  config: Config,
) {
  const startTime = fromGTFSTime(frequency.start_time);
  const endTime = fromGTFSTime(frequency.end_time);
  const headway = moment.duration(frequency.headway_secs, 'seconds');
  frequency.start_formatted_time = startTime.format(config.timeFormat);
  frequency.end_formatted_time = endTime.format(config.timeFormat);
  frequency.headway_min = Math.round(headway.asMinutes());
  return frequency;
}

/*
 * Generate a timetable id.
 */
export function formatTimetableId({
  routeIds,
  directionId,
  days,
  dates,
}: {
  routeIds: string[];
  directionId?: number | null;
  days: {
    monday?: number | null;
    tuesday?: number | null;
    wednesday?: number | null;
    thursday?: number | null;
    friday?: number | null;
    saturday?: number | null;
    sunday?: number | null;
  };
  dates?: number[];
}) {
  let timetableId = routeIds.join('_');

  if (calendarToCalendarCode(days)) {
    timetableId += `|${calendarToCalendarCode(days)}`;
  } else if (dates && dates.length > 0) {
    timetableId += `|${dates.join('_')}`;
  }

  if (!isNullOrEmpty(directionId)) {
    timetableId += `|${directionId}`;
  }

  return timetableId;
}

function createEmptyStoptime(
  stopId: string | null,
  tripId: string,
): FormattedStopTime {
  return {
    id: null,
    trip_id: tripId,
    arrival_time: null,
    departure_time: null,
    location_group_id: null,
    location_id: null,
    stop_id: stopId,
    stop_sequence: null,
    stop_headsign: null,
    start_pickup_drop_off_window: null,
    end_pickup_drop_off_window: null,
    pickup_type: null,
    drop_off_type: null,
    continuous_pickup: null,
    continuous_drop_off: null,
    shape_dist_traveled: null,
    timepoint: null,
    pickup_booking_rule_id: null,
    drop_off_booking_rule_id: null,
  };
}

/*
 * Format stops.
 */
export function formatStops(
  timetable: StopsFormattingTimetable,
  config: Config,
) {
  for (const trip of timetable.orderedTrips) {
    let stopIndex = -1;
    for (const [idx, stoptime] of trip.stoptimes.entries()) {
      // Find a stop for the matching `stop_id` greater than the last `stopIndex`.
      const stop = find(timetable.stops, (st, idx) => {
        if (st.stop_id === stoptime.stop_id && idx > stopIndex) {
          stopIndex = idx;
          return true;
        }

        return false;
      });

      if (!stop) {
        continue;
      }

      // If first stoptime of the trip, remove drop_off_type information
      if (idx === 0) {
        stoptime.drop_off_type = 0;
      }

      // If last stoptime of the trip, remove pickup_type information
      if (idx === trip.stoptimes.length - 1) {
        stoptime.pickup_type = 0;
      }

      // If showing arrival and departure times as separate columns/rows, add
      // trip to the departure stop, unless it is the last stoptime of the trip.
      if (stop.type === 'arrival' && idx < trip.stoptimes.length - 1) {
        const departureStoptime = clone(stoptime);
        departureStoptime.type = 'departure';
        timetable.stops[stopIndex + 1].trips.push(
          formatStopTime(departureStoptime, timetable, config),
        );
      }

      // Show times if it is an arrival stop and is the first stoptime for the trip.
      if (!(stop.type === 'arrival' && idx === 0)) {
        stoptime.type ??= 'arrival';
        stop.trips.push(formatStopTime(stoptime, timetable, config));
      }
      if (stop.type === 'arrival') {
        stopIndex++;
      }
    }

    // Fill in any missing stoptimes for this trip.
    for (const stop of timetable.stops) {
      const lastStopTime = last(stop.trips);
      if (!lastStopTime || lastStopTime.trip_id !== trip.trip_id) {
        stop.trips.push(
          formatStopTime(
            createEmptyStoptime(stop.stop_id, trip.trip_id),
            timetable,
            config,
          ),
        );
      }
    }
  }

  if (timetable.orientation === 'hourly') {
    timetable.stops = filterHourlyTimes(
      timetable.stops,
      timetable.orderedTrips,
    );
  }

  for (const stop of timetable.stops) {
    stop.is_timepoint = stop.trips.some((stoptime) => isTimepoint(stoptime));
  }

  return timetable.stops;
}

/*
 * Formats a stop name.
 */
export function formatStopName(stop: FormattedStop) {
  return `${stop.stop_name}${
    stop.type === 'arrival'
      ? ' (Arrival)'
      : stop.type === 'departure'
        ? ' (Departure)'
        : ''
  }`;
}

/*
 * Formats trip "Continues from".
 */
export function formatTripContinuesFrom(trip: FormattedTrip) {
  return trip.continues_from_route
    ? trip.continues_from_route.route?.route_short_name
    : '';
}

/*
 * Formats trip "Continues as".
 */
export function formatTripContinuesAs(trip: FormattedTrip) {
  return trip.continues_as_route
    ? trip.continues_as_route.route?.route_short_name
    : '';
}

/*
 * Change all stoptimes of a trip so the first trip starts at midnight. Useful
 * for hourly schedules.
 */
export function resetStoptimesToMidnight(trip: FormattedTrip) {
  const offsetSeconds = secondsAfterMidnight(
    first(trip.stoptimes)?.departure_time ?? null,
  );
  if (offsetSeconds > 0) {
    trip.stoptimes = updateStoptimesByOffset(trip, -offsetSeconds);
  }

  return trip;
}

/*
 * Change all stoptimes of a trip by a specified number of seconds. Useful for
 * hourly schedules.
 */
export function updateStoptimesByOffset(
  trip: FormattedTrip,
  offsetSeconds: number,
) {
  return trip.stoptimes.map((stoptime) => {
    delete stoptime._id;
    stoptime.departure_time = updateTimeByOffset(
      stoptime.departure_time,
      offsetSeconds,
    );
    stoptime.arrival_time = updateTimeByOffset(
      stoptime.arrival_time,
      offsetSeconds,
    );
    stoptime.trip_id = trip.trip_id;
    if (trip.baseTripId !== undefined) {
      stoptime.baseTripId = trip.baseTripId;
    }
    return stoptime;
  });
}

/*
 * Format a route color as a hex color.
 */
export function formatRouteColor(route: Row<Gtfs.Routes>) {
  // Defaults to #000000 (black) if no color is provided.
  return /^[a-f0-9]{6}$/i.test(route.route_color ?? '')
    ? `#${route.route_color}`
    : '#000000';
}

/*
 * Format a route text color as a hex color.
 */
export function formatRouteTextColor(route: Row<Gtfs.Routes>) {
  // Defaults to #FFFFFF (white) if no color is provided.
  return /^[a-f0-9]{6}$/i.test(route.route_text_color ?? '')
    ? `#${route.route_text_color}`
    : '#FFFFFF';
}

/*
 * Legacy: Format a label for existing templates that read timetable_label directly.
 * New templates use formatTimetableLabel in formatting_functions.pug.
 */
export function formatTimetableLabel(timetable: TimetableLabelTimetable) {
  if (!isNullOrEmpty(timetable.timetable_label)) {
    return timetable.timetable_label ?? '';
  }

  let timetableLabel = '';

  if (timetable.routes && timetable.routes.length > 0) {
    timetableLabel += 'Route ';
    if (!isNullOrEmpty(timetable.routes[0].route_short_name)) {
      timetableLabel += timetable.routes[0].route_short_name;
    } else if (!isNullOrEmpty(timetable.routes[0].route_long_name)) {
      timetableLabel += timetable.routes[0].route_long_name;
    }
  }

  if (timetable.stops && timetable.stops.length > 0) {
    const firstStop = timetable.stops[0].stop_name;
    const lastStop = timetable.stops[timetable.stops.length - 1].stop_name;
    if (firstStop === lastStop) {
      if (!isNullOrEmpty(timetable.routes?.[0].route_long_name)) {
        timetableLabel += ` - ${timetable.routes?.[0].route_long_name}`;
      }

      timetableLabel += ' - Loop';
    } else {
      timetableLabel += ` - ${firstStop} to ${lastStop}`;
    }
  } else if (timetable.direction_name !== null) {
    timetableLabel += ` to ${timetable.direction_name}`;
  }

  return timetableLabel;
}

/*
 * Format a route name.
 */
export const formatRouteName = (route: Row<Gtfs.Routes>) => {
  if (route.route_long_name === null || route.route_long_name === '') {
    return `Route ${route.route_short_name}`;
  }

  return route.route_long_name ?? 'Unknown';
};

/*
 * Format a route name for use in a filename.
 */
export const formatRouteNameForFilename = (route: Row<Gtfs.Routes>) => {
  if (route.route_short_name) {
    return route.route_short_name.replace(/\s/g, '-');
  } else if (route.route_long_name) {
    return route.route_long_name.replace(/\s/g, '-');
  }

  return 'Unknown';
};

/*
 * Format a list for display.
 */
export const formatListForDisplay = (list: string[]) => {
  return new Intl.ListFormat('en-US', {
    style: 'long',
    type: 'conjunction',
  }).format(list);
};

/*
 * Merge timetables with same `timetable_id`.
 */
export function mergeTimetablesWithSameId(timetables: Row<Gtfs.Timetables>[]) {
  if (timetables.length === 0) {
    return [];
  }

  const mergedTimetables = groupBy(timetables, 'timetable_id');

  return Object.values(mergedTimetables).map((timetableGroup) => ({
    ...omit(timetableGroup[0], 'route_id'),
    route_ids: timetableGroup.map((timetable) => timetable.route_id),
  }));
}
