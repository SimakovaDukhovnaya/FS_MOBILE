#!/usr/bin/env node
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { applyAndroidEnv } from '../helpers/android-env.js';
import { ensureEmulatorRunning, getAvdName } from '../helpers/android-emulator.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });
dotenv.config({ path: path.join(rootDir, '.env.local'), override: true });
applyAndroidEnv();

try {
  const udid = await ensureEmulatorRunning(getAvdName());
  console.log(`Готово: ${udid}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
