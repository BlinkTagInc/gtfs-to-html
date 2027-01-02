import moment from 'moment';

type CalendarBit = '0' | '1';
export type CalendarCode =
  `${CalendarBit}${CalendarBit}${CalendarBit}${CalendarBit}${CalendarBit}${CalendarBit}${CalendarBit}`;

/*
 * Convert a GTFS formatted time string into a moment less than 24 hours.
 * Uses UTC because a local time may not exist on the day the clocks change.
 */
export function fromGTFSTime(timeString: string | null) {
  const duration = moment.duration(timeString);

  return moment.utc({
    hour: duration.hours(),
    minute: duration.minutes(),
    second: duration.seconds(),
  });
}

/*
 * Convert a moment into a GTFS formatted time string.
 */
export function toGTFSTime(time: moment.Moment) {
  return time.format('HH:mm:ss');
}

/*
 * Convert a object of weekdays into a a string containing 1s and 0s.
 */
export function calendarToCalendarCode(calendar: {
  monday?: number | null;
  tuesday?: number | null;
  wednesday?: number | null;
  thursday?: number | null;
  friday?: number | null;
  saturday?: number | null;
  sunday?: number | null;
}): CalendarCode | '' {
  if (Object.values(calendar).every((value) => value === null)) {
    return '';
  }

  return `${calendar.monday === 1 ? 1 : 0}${calendar.tuesday === 1 ? 1 : 0}${calendar.wednesday === 1 ? 1 : 0}${calendar.thursday === 1 ? 1 : 0}${calendar.friday === 1 ? 1 : 0}${calendar.saturday === 1 ? 1 : 0}${calendar.sunday === 1 ? 1 : 0}`;
}

/*
 * Convert a string of 1s and 0s representing a weekday to an object.
 */
export function calendarCodeToCalendar(code: CalendarCode) {
  const days = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
  ] as const;
  const calendar: {
    monday?: null | 0 | 1;
    tuesday?: null | 0 | 1;
    wednesday?: null | 0 | 1;
    thursday?: null | 0 | 1;
    friday?: null | 0 | 1;
    saturday?: null | 0 | 1;
    sunday?: null | 0 | 1;
  } = {};

  for (const [index, day] of days.entries()) {
    calendar[day] = code[index] === '1' ? 1 : 0;
  }

  return calendar;
}

/* Concert an object of weekdays and a date range into a list of dates. */
export function calendarToDateList(
  calendar: {
    monday?: number | null;
    tuesday?: number | null;
    wednesday?: number | null;
    thursday?: number | null;
    friday?: number | null;
    saturday?: number | null;
    sunday?: number | null;
  },
  startDate: number,
  endDate: number | null,
) {
  if (!startDate || !endDate) {
    return [];
  }

  const activeWeekdays = [
    calendar.monday === 1 ? 1 : null,
    calendar.tuesday === 1 ? 2 : null,
    calendar.wednesday === 1 ? 3 : null,
    calendar.thursday === 1 ? 4 : null,
    calendar.friday === 1 ? 5 : null,
    calendar.saturday === 1 ? 6 : null,
    calendar.sunday === 1 ? 7 : null,
  ].filter((weekday): weekday is number => weekday !== null);

  if (activeWeekdays.length === 0) {
    return [];
  }

  const activeWeekdaySet = new Set(activeWeekdays);
  const dates = new Set<number>();
  const date = moment(startDate.toString(), 'YYYYMMDD');
  const endDateMoment = moment(endDate.toString(), 'YYYYMMDD');

  while (date.isSameOrBefore(endDateMoment)) {
    const isoWeekday = date.isoWeekday();
    if (activeWeekdaySet.has(isoWeekday)) {
      dates.add(parseInt(date.format('YYYYMMDD'), 10));
    }
    date.add(1, 'day');
  }

  return Array.from(dates);
}

/*
 * Combine a list of calendars into a single calendar.
 */
export function combineCalendars(
  calendars: {
    monday?: number | null;
    tuesday?: number | null;
    wednesday?: number | null;
    thursday?: number | null;
    friday?: number | null;
    saturday?: number | null;
    sunday?: number | null;
  }[],
) {
  const combinedCalendar: {
    monday: 0 | 1;
    tuesday: 0 | 1;
    wednesday: 0 | 1;
    thursday: 0 | 1;
    friday: 0 | 1;
    saturday: 0 | 1;
    sunday: 0 | 1;
  } = {
    monday: 0,
    tuesday: 0,
    wednesday: 0,
    thursday: 0,
    friday: 0,
    saturday: 0,
    sunday: 0,
  };

  for (const calendar of calendars) {
    for (const day of Object.keys(
      combinedCalendar,
    ) as (keyof typeof combinedCalendar)[]) {
      if (calendar[day] === 1) {
        combinedCalendar[day] = 1;
      }
    }
  }

  return combinedCalendar;
}

/*
 * Get number of seconds after midnight of a GTFS formatted time string.
 */
export function secondsAfterMidnight(timeString: string | null) {
  return moment.duration(timeString).asSeconds();
}

/*
 * Get number of minutes after midnight of a GTFS formatted time string.
 */
export function minutesAfterMidnight(timeString: string | null) {
  return moment.duration(timeString).asMinutes();
}

/*
 * Add specified number of seconds to a GTFS formatted time string.
 */
export function updateTimeByOffset(
  timeString: string | null,
  offsetSeconds: number,
) {
  if (timeString === null) {
    return null;
  }
  let seconds = secondsAfterMidnight(timeString) + offsetSeconds;
  // Retain the existing previous-day wrap for negative offsets, while keeping
  // extended GTFS hours (25:00, 26:00, ...) on the same service day.
  if (seconds < 0) {
    seconds = ((seconds % 86400) + 86400) % 86400;
  }
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
}
