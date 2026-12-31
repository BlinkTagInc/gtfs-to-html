import { createWriteStream } from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { ZipFile } from 'yazl';

export async function archiveFiles(directory: string, files: string[]) {
  const archive = new ZipFile();
  const output = createWriteStream(path.join(directory, 'timetables.zip'));
  // yazl reports input file errors on ZipFile separately from its output stream.
  archive.on('error', (error) => output.destroy(error));
  const done = pipeline(archive.outputStream, output);
  try {
    for (const name of files) {
      archive.addFile(path.join(directory, name), name);
    }
    archive.end();
  } catch (error) {
    output.destroy(error instanceof Error ? error : new Error(String(error)));
  }
  await done;
}
