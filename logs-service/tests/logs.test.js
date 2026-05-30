const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');

const app = require('../app');
const Log = require('../models/Log');

/**
 * Builds a valid log document for endpoint tests.
 * @param {Object} overrides - Field values that should replace the defaults.
 * @returns {Object} A valid log document.
 */
function validLog(overrides = {}) {
  // Keep the default entry aligned with the shared logs schema.
  return {
    level: 'info',
    time: new Date('2026-01-01T00:00:00.000Z'),
    msg: 'GET /api/test',
    service: 'logs-service',
    method: 'GET',
    // url, status and duration plus any per-test overrides.
    url: '/api/test',
    status: 200,
    duration_ms: 5,
    ...overrides,
  };
}

/**
 * Registers all logs service endpoint tests.
 * @returns {void}
 */
function registerLogsServiceTests() {
  let mongoServer;

  /**
   * Starts an isolated in-memory MongoDB instance for tests.
   * @returns {Promise<void>} Resolves after MongoDB is connected.
   */
  async function connectTestDatabase() {
    // Use an in-memory database so tests never touch real data.
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }

  /**
   * Clears the logs collection after each test for isolation.
   * @returns {Promise<void>} Resolves after the collection is empty.
   */
  async function clearDatabase() {
    // Let deferred request-log writes settle before clearing the collection.
    await new Promise((resolve) => setTimeout(resolve, 50));

    // Remove all logs without dropping the database connection.
    await Log.deleteMany({});
  }

  /**
   * Stops the in-memory database after all tests finish.
   * @returns {Promise<void>} Resolves after all resources are released.
   */
  async function disconnectTestDatabase() {
    // Disconnect Mongoose before stopping the backing server.
    await mongoose.disconnect();
    await mongoServer.stop();
  }

  beforeAll(connectTestDatabase);
  afterEach(clearDatabase);
  afterAll(disconnectTestDatabase);

  describe('GET /api/logs', registerGetLogsTests);
}

/**
 * Registers tests for retrieving stored logs.
 * @returns {void}
 */
function registerGetLogsTests() {
  /**
   * Verifies an empty array is returned when no logs exist yet.
   * @returns {Promise<void>} Resolves after the assertion completes.
   */
  async function returnsEmptyArray() {
    // The request's own log is written only after the response is sent.
    const response = await request(app).get('/api/logs').expect(200);

    // At read time the collection was still empty.
    expect(response.body).toEqual([]);
  }

  /**
   * Verifies persisted logs are returned by the endpoint.
   * @returns {Promise<void>} Resolves after the assertion completes.
   */
  async function returnsStoredLogs() {
    // Seed two logs directly so this test focuses on the GET endpoint.
    await Log.create([
      validLog({ msg: 'first', time: new Date('2026-01-01T00:00:00.000Z') }),
      validLog({ msg: 'second', time: new Date('2026-01-02T00:00:00.000Z') }),
    ]);

    const response = await request(app).get('/api/logs').expect(200);

    // Both seeded logs should be present in the response.
    const messages = response.body.map((log) => log.msg);
    expect(messages).toContain('first');
    expect(messages).toContain('second');
  }

  /**
   * Verifies each request is itself written to the logs collection.
   * @returns {Promise<void>} Resolves after the assertion completes.
   */
  async function persistsRequestLog() {
    // Trigger one request that should be logged after the response finishes.
    await request(app).get('/api/logs').expect(200);

    // Allow the deferred finish handler to complete its write.
    await new Promise((resolve) => setTimeout(resolve, 50));

    // The logs collection should now contain the request's own entry.
    const stored = await Log.findOne({ url: '/api/logs' }).lean();
    expect(stored).not.toBeNull();
    expect(stored.method).toBe('GET');
    expect(stored.status).toBe(200);
  }

  test('returns an empty array when no logs exist', returnsEmptyArray);
  test('returns stored logs', returnsStoredLogs);
  test('persists each request to the logs collection', persistsRequestLog);
}

describe('Logs service endpoints', registerLogsServiceTests);
