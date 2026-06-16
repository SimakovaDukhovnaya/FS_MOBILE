import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const rootDir = path.resolve(__dirname, '..');

/**
 * Загружает .env и .env.local относительно корня проекта.
 * override: true — чтобы значения из файлов побеждали устаревшие export в shell/IDE.
 */
export function loadProjectEnv() {
  const envPath = path.join(rootDir, '.env');
  const localPath = path.join(rootDir, '.env.local');

  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
  }

  if (fs.existsSync(localPath)) {
    dotenv.config({ path: localPath, override: true });
  }
}
