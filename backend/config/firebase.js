/**
 * Firebase Admin SDK Configuration
 *
 * Initializes the Firebase Admin SDK using a service account key.
 * Exports the Firestore database instance for use throughout the app.
 */

const admin = require('firebase-admin');
const path = require('path');
const logger = require('../middleware/logger');

/**
 * Initialize Firebase Admin SDK.
 * Uses GOOGLE_APPLICATION_CREDENTIALS env var to locate the service account key.
 * Falls back to a local serviceAccountKey.json if the env var points to a relative path.
 */
function initializeFirebase() {
  try {
    // If we're using the emulator, we don't need a service account key
    if (process.env.FIRESTORE_EMULATOR_HOST) {
      if (admin.apps.length === 0) {
        admin.initializeApp({
          projectId: process.env.FIREBASE_PROJECT_ID || 'prarambh-demo',
        });
      }
      logger.info('Firebase initialized in EMULATOR mode');
      return admin.app();
    }

    const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || './serviceAccountKey.json';
    const resolvedPath = path.resolve(__dirname, '..', credentialPath);

    if (admin.apps.length > 0) {
      return admin.app();
    }

    // Try to load service account
    const serviceAccount = require(resolvedPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: process.env.FIREBASE_PROJECT_ID || serviceAccount.project_id,
    });

    logger.info(`Firebase initialized for project: ${admin.app().options.projectId}`);
    return admin.app();
  } catch (error) {
    logger.error('❌ Firebase Initialization Error:');
    logger.error(`   ${error.message}`);
    logger.warn('   To run without a service account key, start the Firebase Emulator and set FIRESTORE_EMULATOR_HOST.');
    
    // Fallback to avoid breaking the entire process start, 
    // but Firestore calls will fail unless the emulator is running.
    if (admin.apps.length === 0) {
      admin.initializeApp({
        projectId: process.env.FIREBASE_PROJECT_ID || 'prarambh-demo',
      });
    }
    return admin.app();
  }
}

// Initialize on require
initializeFirebase();

// Export Firestore instance and admin SDK
const db = admin.firestore();
const messaging = admin.messaging();

module.exports = { admin, db, messaging };
