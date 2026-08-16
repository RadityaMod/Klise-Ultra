import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createOrderId } from './payment.js';

export function createOrderCounter({ filePath, prefix }) {
  let queue = Promise.resolve();

  async function reserveNextOrderId() {
    await mkdir(path.dirname(filePath), { recursive: true });

    let sequence = 0;
    try {
      const history = await readFile(filePath, 'utf8');
      const entries = history.match(/^\d+$/gm);
      sequence = entries ? Number.parseInt(entries.at(-1), 10) : 0;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    const nextSequence = sequence + 1;
    await writeFile(filePath, `${nextSequence}\n`, 'utf8');
    return createOrderId(prefix, nextSequence);
  }

  return {
    next() {
      const reservation = queue.then(reserveNextOrderId);
      queue = reservation.catch(() => {});
      return reservation;
    },
  };
}
