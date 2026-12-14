#!/usr/bin/env node

import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { isGtfsError } from 'gtfs';

import packageJson from '../../package.json' with { type: 'json' };
import { getConfig } from '../lib/file-utils.js';
import { formatError, formatStackTrace } from '../lib/log-utils.ts';
import gtfsToHtml, { isGtfsToHtmlError } from '../index.js';

const { argv } = yargs(hideBin(process.argv))
  .usage('Usage: $0 --configPath ./config.json')
  .version(packageJson.version)
  .help()
  .option('c', {
    alias: 'configPath',
    describe: 'Path to config file',
    default: './config.json',
    type: 'string',
  })
  .option('s', {
    alias: 'skipImport',
    describe: 'Don’t import GTFS file.',
    type: 'boolean',
  })
  .default('skipImport', undefined)
  .option('t', {
    alias: 'showOnlyTimepoint',
    describe: 'Show only stops with a `timepoint` value in `stops.txt`',
    type: 'boolean',
  })
  .default('showOnlyTimepoint', undefined);

const handleError = (error: Error | string = 'Unknown Error') => {
  const isKnownOperationalError =
    isGtfsToHtmlError(error) || isGtfsError(error);

  process.stdout.write(
    `\n${formatError(error, { verbosity: isKnownOperationalError ? 'user' : 'developer' })}\n`,
  );

  if (!isKnownOperationalError) {
    console.error(formatStackTrace(error));
  }

  process.exit(1);
};

const setupImport = async () => {
  const resolvedArgv = await argv;
  const config = await getConfig({
    configPath: resolvedArgv.c,
    skipImport: resolvedArgv.s,
    showOnlyTimepoint: resolvedArgv.t,
  });
  await gtfsToHtml(config);
  process.exit();
};

setupImport().catch(handleError);
