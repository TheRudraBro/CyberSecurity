import { readFileSync } from 'node:fs';
import { initializeApp } from 'firebase-admin/app';

/** Initialises the Admin SDK. Uses GOOGLE_APPLICATION_CREDENTIALS, or the emulators if FIRESTORE_EMULATOR_HOST is set. */
export function init() {
  let projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    try { projectId = JSON.parse(readFileSync(new URL('../.firebaserc', import.meta.url), 'utf8')).projects.default; } catch { /* ignore */ }
  }
  if (!projectId || projectId === 'your-firebase-project-id') {
    console.error('Set your project id in .firebaserc or FIREBASE_PROJECT_ID before running this script.');
    process.exit(1);
  }
  const emulator = process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (!emulator && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('Set GOOGLE_APPLICATION_CREDENTIALS to the path of a service-account JSON key (never commit it), or use the emulators.');
    process.exit(1);
  }
  initializeApp({ projectId });
  console.log(`Project: ${projectId}${emulator ? ' (emulator)' : ''}`);
}
