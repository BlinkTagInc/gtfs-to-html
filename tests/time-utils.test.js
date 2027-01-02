import assert from 'node:assert/strict';
import test from 'node:test';
import { fromGTFSTime, toGTFSTime } from '../src/lib/time-utils.ts';

test('keeps GTFS times unchanged on the day the clocks go forward', (t) => {
  const originalTimezone = process.env.TZ;
  t.after(() => {
    if (originalTimezone === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = originalTimezone;
    }
  });
  process.env.TZ = 'America/Los_Angeles';
  // 2:00am to 2:59am does not exist in Los Angeles on March 14, 2027.
  t.mock.timers.enable({
    apis: ['Date'],
    now: new Date('2027-03-14T20:00:00Z'),
  });

  assert.equal(toGTFSTime(fromGTFSTime('01:59:00')), '01:59:00');
  assert.equal(toGTFSTime(fromGTFSTime('02:30:00')), '02:30:00');
  assert.equal(toGTFSTime(fromGTFSTime('26:30:00')), '02:30:00');
  assert.equal(toGTFSTime(fromGTFSTime('03:00:00')), '03:00:00');
});
