require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../user-service/models/User');

// The project specification requires the database to contain exactly one
// imaginary user at submission time: id 123123, mosh israeli.
const SEED_USER = {
  id: 123123,
  first_name: 'mosh',
  last_name: 'israeli',
  birthday: new Date('1990-01-01'),
};

/**
 * Inserts the canonical seed user if it does not already exist.
 * @returns {Promise<void>} Resolves after the seed attempt completes.
 */
async function seed() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.error('MONGODB_URI is missing from .env');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);

  // Upsert by the public numeric id so the script is idempotent.
  await User.updateOne(
    { id: SEED_USER.id },
    { $setOnInsert: SEED_USER },
    { upsert: true }
  );

  console.log(`Seeded user ${SEED_USER.id} (${SEED_USER.first_name} ${SEED_USER.last_name})`);
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('seed failed:', error.message);
  process.exit(1);
});
