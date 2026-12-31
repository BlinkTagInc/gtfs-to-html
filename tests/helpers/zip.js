import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { buffer } from 'node:stream/consumers';
import { crc32 } from 'node:zlib';
import { openPromise } from 'yauzl';

export async function assertArchiveMatchesFiles({
  archivePath,
  outputDirectory,
  files,
}) {
  const archive = await openPromise(archivePath, {
    lazyEntries: true,
    autoClose: false,
    strictFileNames: true,
  });
  try {
    const remaining = new Set(files);
    for await (const entry of archive.eachEntry()) {
      assert.ok(
        remaining.delete(entry.fileName),
        `Unexpected entry: ${entry.fileName}`,
      );
      const contents = await buffer(await archive.openReadStreamPromise(entry));
      assert.equal(crc32(contents), entry.crc32);
      assert.deepEqual(
        contents,
        await readFile(path.join(outputDirectory, entry.fileName)),
      );
    }
    assert.deepEqual([...remaining], []);
  } finally {
    const closed = once(archive, 'close');
    archive.close();
    await closed;
  }
}
