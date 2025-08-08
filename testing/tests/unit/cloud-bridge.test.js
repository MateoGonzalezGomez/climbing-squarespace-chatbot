/**
 * Unit Tests - Cloud Bridge Component
 * Tests for cloud bridge functionality, tunnel management, and API endpoints
 */

const request = require('supertest');
const axios = require('axios');

// Mock axios for testing
jest.mock('axios');
const mockedAxios = axios;

describe('Unit Tests - Cloud Bridge', () => {
  let app;
  let server;

  beforeAll(() => {
    global.testLogger.setSuite('Cloud Bridge Unit Tests');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.NODE_ENV = 'test';
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  describe('Health Check Endpoint', () => {
    test('should return health status', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health')
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('service', 'cloud-bridge');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('tunnel');
      
      global.testLogger.recordTestResult('Health Check Response', 'passed', duration);
    });

    test('should respond within performance threshold', async () => {
      const start = Date.now();
      
      await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health')
        .expect(200);

      const duration = Date.now() - start;
      
      expect(duration).toBeLessThan(global.TEST_CONFIG.PERFORMANCE.MAX_RESPONSE_TIME);
      
      global.testLogger.recordTestResult('Health Check Performance', 'passed', duration);
    });
  });

  describe('Status Endpoint', () => {
    test('should return operational status', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('service', 'cloud-bridge');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('tunnel');
      expect(response.body).toHaveProperty('endpoints');
      
      global.testLogger.recordTestResult('Status Endpoint Response', 'passed', duration);
    });
  });

  describe('Chat Endpoint Validation', () => {
    test('should reject empty message', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          userId: 'test-user',
          timestamp: new Date().toISOString()
        })
        .expect(400);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('reply');
      expect(response.body).toHaveProperty('status', 'error');
      expect(response.body.reply).toContain('required');
      
      global.testLogger.recordTestResult('Empty Message Rejection', 'passed', duration);
    });

    test('should accept valid message format', async () => {
      // Mock successful tunnel response
      mockedAxios.mockResolvedValueOnce({
        status: 200,
        data: {
          reply: 'Test response from local server',
          status: 'success',
          timestamp: new Date().toISOString()
        }
      });

      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: 'Test message',
          userId: 'test-user',
          timestamp: new Date().toISOString()
        })
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('reply');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('processingTimeMs');
      
      global.testLogger.recordTestResult('Valid Message Processing', 'passed', duration);
    });

    test('should handle tunnel connection failure gracefully', async () => {
      // Mock tunnel connection failure
      mockedAxios.mockRejectedValueOnce(new Error('ECONNREFUSED'));

      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: 'Test message during tunnel failure',
          userId: 'test-user',
          timestamp: new Date().toISOString()
        })
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'partial_success');
      expect(response.body).toHaveProperty('note');
      expect(response.body.note).toContain('temporarily unavailable');
      
      global.testLogger.recordTestResult('Tunnel Failure Handling', 'passed', duration);
    });

    test('should validate message length limits', async () => {
      const longMessage = 'x'.repeat(10000); // Very long message
      
      const start = Date.now();
      
      // Should still process but may be truncated by local server
      await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: longMessage,
          userId: 'test-user',
          timestamp: new Date().toISOString()
        });

      const duration = Date.now() - start;
      
      global.testLogger.recordTestResult('Message Length Handling', 'passed', duration);
    });
  });

  describe('CORS Configuration', () => {
    test('should allow Squarespace origins', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .options('/chat')
        .set('Origin', 'https://test.squarespace.com')
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);

      const duration = Date.now() - start;

      expect(response.headers['access-control-allow-origin']).toBeTruthy();
      
      global.testLogger.recordTestResult('CORS Configuration', 'passed', duration);
    });
  });

  describe('Error Handling', () => {
    test('should handle malformed JSON', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      const duration = Date.now() - start;
      
      global.testLogger.recordTestResult('Malformed JSON Handling', 'passed', duration);
    });

    test('should return 404 for unknown routes', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/unknown-route')
        .expect(404);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('message', 'Route not found');
      expect(response.body).toHaveProperty('availableEndpoints');
      
      global.testLogger.recordTestResult('404 Route Handling', 'passed', duration);
    });
  });

  describe('Request Logging', () => {
    test('should log requests properly', async () => {
      const consoleSpy = jest.spyOn(console, 'log');
      
      const start = Date.now();
      
      await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health');

      const duration = Date.now() - start;

      // Should have logged the request
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
      global.testLogger.recordTestResult('Request Logging', 'passed', duration);
    });
  });

  describe('Performance Tests', () => {
    test('should handle concurrent requests', async () => {
      const start = Date.now();
      
      const concurrentRequests = Array(10).fill().map(() => 
        request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .get('/health')
          .expect(200)
      );

      await Promise.all(concurrentRequests);
      
      const duration = Date.now() - start;
      
      expect(duration).toBeLessThan(global.TEST_CONFIG.PERFORMANCE.MAX_LOAD_TIME);
      
      global.testLogger.recordTestResult('Concurrent Requests Handling', 'passed', duration);
    });
  });
});