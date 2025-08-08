/**
 * Unit Tests - Local Server Component
 * Tests for local server functionality, message processing, and API endpoints
 */

const request = require('supertest');

describe('Unit Tests - Local Server', () => {
  beforeAll(() => {
    global.testLogger.setSuite('Local Server Unit Tests');
  });

  describe('Health Check Endpoint', () => {
    test('should return health status', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .get('/health')
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'healthy');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('memory');
      expect(response.body).toHaveProperty('port');
      
      global.testLogger.recordTestResult('Local Server Health Check', 'passed', duration);
    });

    test('should respond quickly to health checks', async () => {
      const start = Date.now();
      
      await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .get('/health')
        .expect(200);

      const duration = Date.now() - start;
      
      expect(duration).toBeLessThan(global.TEST_CONFIG.PERFORMANCE.MAX_RESPONSE_TIME);
      
      global.testLogger.recordTestResult('Health Check Performance', 'passed', duration);
    });
  });

  describe('Message Processing Endpoint', () => {
    test('should process valid message', async () => {
      const start = Date.now();
      
      const testMessage = {
        message: 'Hello, this is a test message',
        userId: 'test-user-123',
        timestamp: new Date().toISOString(),
        source: 'test-suite'
      };

      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send(testMessage)
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('reply');
      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('messageLength', testMessage.message.length);
      expect(response.body).toHaveProperty('processedBy', 'local-server');
      
      global.testLogger.recordTestResult('Valid Message Processing', 'passed', duration);
    });

    test('should reject missing message field', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          userId: 'test-user-123',
          timestamp: new Date().toISOString()
        })
        .expect(400);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'error');
      expect(response.body).toHaveProperty('reply');
      expect(response.body.reply).toContain('Missing required field: message');
      
      global.testLogger.recordTestResult('Missing Message Rejection', 'passed', duration);
    });

    test('should handle empty message', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          message: '',
          userId: 'test-user-123',
          timestamp: new Date().toISOString()
        })
        .expect(400);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'error');
      
      global.testLogger.recordTestResult('Empty Message Handling', 'passed', duration);
    });

    test('should handle whitespace-only message', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          message: '   \n\t   ',
          userId: 'test-user-123',
          timestamp: new Date().toISOString()
        })
        .expect(400);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'error');
      
      global.testLogger.recordTestResult('Whitespace Message Handling', 'passed', duration);
    });

    test('should process message without optional fields', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          message: 'Test message without optional fields'
        })
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('reply');
      
      global.testLogger.recordTestResult('Message Without Optional Fields', 'passed', duration);
    });

    test('should handle large messages', async () => {
      const start = Date.now();
      
      const largeMessage = 'A'.repeat(5000); // 5KB message
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          message: largeMessage,
          userId: 'test-user-123',
          timestamp: new Date().toISOString()
        })
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('messageLength', 5000);
      
      global.testLogger.recordTestResult('Large Message Handling', 'passed', duration);
    });

    test('should handle special characters in message', async () => {
      const start = Date.now();
      
      const specialMessage = '🧗‍♂️ Test with émojis and spëcial ñ characters! @#$%^&*()';
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          message: specialMessage,
          userId: 'test-user-123',
          timestamp: new Date().toISOString()
        })
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body.reply).toContain(specialMessage);
      
      global.testLogger.recordTestResult('Special Characters Handling', 'passed', duration);
    });
  });

  describe('Root Endpoint', () => {
    test('should return service information', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .get('/')
        .expect(200);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('message', 'Climbing Chatbot Local Server');
      expect(response.body).toHaveProperty('status', 'running');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('endpoints');
      
      global.testLogger.recordTestResult('Root Endpoint Information', 'passed', duration);
    });
  });

  describe('Error Handling', () => {
    test('should return 404 for unknown routes', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .get('/unknown-endpoint')
        .expect(404);

      const duration = Date.now() - start;

      expect(response.body).toHaveProperty('message', 'Route not found');
      expect(response.body).toHaveProperty('availableEndpoints');
      
      global.testLogger.recordTestResult('404 Handling', 'passed', duration);
    });

    test('should handle malformed JSON gracefully', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .set('Content-Type', 'application/json')
        .send('{ invalid json }')
        .expect(400);

      const duration = Date.now() - start;
      
      global.testLogger.recordTestResult('Malformed JSON Handling', 'passed', duration);
    });
  });

  describe('CORS Configuration', () => {
    test('should handle CORS preflight requests', async () => {
      const start = Date.now();
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .options('/api/message')
        .set('Origin', 'http://localhost:3000')
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);

      const duration = Date.now() - start;
      
      global.testLogger.recordTestResult('CORS Preflight Handling', 'passed', duration);
    });
  });

  describe('Performance Tests', () => {
    test('should handle multiple concurrent requests', async () => {
      const start = Date.now();
      
      const concurrentRequests = Array(20).fill().map((_, index) => 
        request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
          .post('/api/message')
          .send({
            message: `Concurrent test message ${index}`,
            userId: `test-user-${index}`,
            timestamp: new Date().toISOString()
          })
          .expect(200)
      );

      const results = await Promise.all(concurrentRequests);
      
      const duration = Date.now() - start;
      
      expect(results).toHaveLength(20);
      results.forEach(response => {
        expect(response.body).toHaveProperty('status', 'success');
      });
      
      global.testLogger.recordTestResult('Concurrent Requests Performance', 'passed', duration);
    });

    test('should maintain performance under load', async () => {
      const start = Date.now();
      
      const requests = Array(50).fill().map((_, index) => 
        request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
          .post('/api/message')
          .send({
            message: `Load test message ${index}`,
            userId: `load-test-user-${index}`,
            timestamp: new Date().toISOString()
          })
      );

      await Promise.all(requests);
      
      const duration = Date.now() - start;
      
      // Should complete all 50 requests within reasonable time
      expect(duration).toBeLessThan(global.TEST_CONFIG.PERFORMANCE.MAX_LOAD_TIME);
      
      global.testLogger.recordTestResult('Load Performance Test', 'passed', duration);
    });
  });

  describe('Request Logging', () => {
    test('should log incoming requests', async () => {
      const consoleSpy = jest.spyOn(console, 'log');
      
      const start = Date.now();
      
      await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .post('/api/message')
        .send({
          message: 'Test logging',
          userId: 'test-user',
          timestamp: new Date().toISOString()
        });

      const duration = Date.now() - start;

      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
      global.testLogger.recordTestResult('Request Logging Verification', 'passed', duration);
    });
  });
});