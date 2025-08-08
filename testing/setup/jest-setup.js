/**
 * Jest Setup Configuration
 * Global setup for all test suites
 */

const { TestLogger } = require('../utils/test-logger');

// Global test configuration
global.testLogger = new TestLogger();
global.TEST_CONFIG = {
  TIMEOUT: {
    SHORT: 5000,
    MEDIUM: 15000,
    LONG: 30000,
    EXTENDED: 60000
  },
  ENDPOINTS: {
    CLOUD_BRIDGE: process.env.CLOUD_BRIDGE_URL || 'http://localhost:3000',
    LOCAL_SERVER: process.env.LOCAL_SERVER_URL || 'http://localhost:3001',
    TUNNEL_URL: process.env.TUNNEL_URL || null
  },
  RETRY: {
    MAX_ATTEMPTS: 3,
    DELAY_MS: 2000
  },
  PERFORMANCE: {
    MAX_RESPONSE_TIME: 5000,
    MAX_LOAD_TIME: 10000
  }
};

// Global test helpers
global.sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

global.retryOperation = async (operation, maxAttempts = 3, delayMs = 1000) => {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === maxAttempts) {
        throw error;
      }
      await global.sleep(delayMs * attempt);
    }
  }
};

global.measureTime = async (operation) => {
  const start = Date.now();
  const result = await operation();
  const duration = Date.now() - start;
  return { result, duration };
};

// Jest timeout setup
jest.setTimeout(30000);

// Global setup
beforeAll(() => {
  console.log('🚀 Starting test suite execution...');
  console.log(`📍 Cloud Bridge URL: ${global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE}`);
  console.log(`📍 Local Server URL: ${global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER}`);
  console.log(`📍 Tunnel URL: ${global.TEST_CONFIG.ENDPOINTS.TUNNEL_URL || 'Not set'}`);
});

// Global teardown
afterAll(() => {
  console.log('✅ Test suite execution completed');
});

// Global error handling
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});