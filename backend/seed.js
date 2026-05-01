/**
 * Seed Script
 * 
 * Populates the Firestore database with sample data from sample-data.json.
 * Useful for local development and testing.
 */

require('dotenv').config();
const { db, admin } = require('./config/firebase');
const sampleData = require('./sample-data.json');
const logger = require('./middleware/logger');
const { 
  SOURCE_COLLECTION, 
  OPPORTUNITY_COLLECTION, 
  USER_COLLECTION 
} = require('./models/schemas');

async function seedDatabase() {
  logger.info('Starting database seeding...');

  try {
    // 1. Seed Sources
    logger.info(`Seeding ${sampleData.sources.length} sources...`);
    for (const source of sampleData.sources) {
      const { id, ...data } = source;
      // Convert timestamps if necessary, but Firestore Admin SDK handles ISO strings okay for basic types
      // For real Dates, we use Firestore FieldValue
      const docData = {
        ...data,
        createdAt: data.createdAt ? new Date(data.createdAt) : admin.firestore.FieldValue.serverTimestamp(),
        lastChecked: data.lastChecked ? new Date(data.lastChecked) : null
      };
      await db.collection(SOURCE_COLLECTION).doc(id).set(docData);
    }

    // 2. Seed Opportunities
    logger.info(`Seeding ${sampleData.opportunities.length} opportunities...`);
    for (const opp of sampleData.opportunities) {
      const { id, ...data } = opp;
      const docData = {
        ...data,
        createdAt: data.createdAt ? new Date(data.createdAt) : admin.firestore.FieldValue.serverTimestamp(),
        verifiedAt: data.verifiedAt ? new Date(data.verifiedAt) : null
      };
      await db.collection(OPPORTUNITY_COLLECTION).doc(id).set(docData);
    }

    // 3. Seed Users
    logger.info(`Seeding ${sampleData.users.length} users...`);
    for (const user of sampleData.users) {
      const { id, ...data } = user;
      const docData = {
        ...data,
        createdAt: data.createdAt ? new Date(data.createdAt) : admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: data.updatedAt ? new Date(data.updatedAt) : admin.firestore.FieldValue.serverTimestamp()
      };
      await db.collection(USER_COLLECTION).doc(id).set(docData);
    }

    logger.info('Database seeding completed successfully! 🎉');
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error);
    process.exit(1);
  }
}

seedDatabase();
