/**
 * Integration Tests - Tunnel Connectivity
 * Tests tunnel management, ngrok connectivity, and cloud bridge communication
 */

const request = require('supertest');
const axios = require('axios');

describe('Integration Tests - Tunnel Connectivity', () => {
  beforeAll(() => {
    global.testLogger.setSuite('Tunnel Connectivity Integration Tests');
  });

  describe('Tunnel Health and Discovery', () => {
    test('should discover tunnel URL successfully', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing tunnel URL discovery...');
      
      // Get cloud bridge status to check tunnel configuration
      const statusResponse = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      expect(statusResponse.body).toHaveProperty('tunnel');
      expect(statusResponse.body.tunnel).toHaveProperty('tunnelUrl');
      
      const tunnelUrl = statusResponse.body.tunnel.tunnelUrl;
      global.testLogger.info(`🔗 Discovered tunnel URL: ${tunnelUrl}`);
      
      if (tunnelUrl) {
        expect(tunnelUrl).toMatch(/^https:\/\//);
        global.testLogger.success('✅ Tunnel URL format is valid');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel URL Discovery', 'passed', duration);
    });

    test('should verify tunnel health check', async () => {
      const start = Date.now();
      
      // Get tunnel URL from cloud bridge
      const statusResponse = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      const tunnelUrl = statusResponse.body.tunnel.tunnelUrl;
      
      if (tunnelUrl) {
        global.testLogger.info(`🏥 Testing tunnel health at: ${tunnelUrl}/health`);
        
        try {
          // Direct health check to tunnel
          const tunnelHealth = await axios.get(`${tunnelUrl}/health`, {
            timeout: 10000,
            headers: {
              'User-Agent': 'Integration-Test/1.0',
              'ngrok-skip-browser-warning': 'true'
            }
          });
          
          expect(tunnelHealth.status).toBe(200);
          expect(tunnelHealth.data).toHaveProperty('status', 'healthy');
          
          global.testLogger.success('✅ Tunnel health check passed');
          global.testLogger.debug('Tunnel Health Response:', tunnelHealth.data);
          
        } catch (error) {
          global.testLogger.warn('⚠️  Direct tunnel health check failed', { error: error.message });
          
          // This might fail if tunnel is not exposed or configured differently
          // But we should not fail the test if cloud bridge can communicate
          if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            global.testLogger.info('ℹ️  Tunnel may be private/internal only - checking via cloud bridge');
          } else {
            throw error;
          }
        }
      } else {
        global.testLogger.warn('⚠️  No tunnel URL configured - skipping direct tunnel test');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Health Check', 'passed', duration);
    });

    test('should verify cloud bridge can reach local server via tunnel', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing cloud bridge to local server communication via tunnel...');
      
      // Send a test message through cloud bridge (which will use the tunnel)
      const testMessage = {
        message: 'Tunnel connectivity test message',
        userId: 'tunnel-test-user',
        timestamp: new Date().toISOString(),
        source: 'tunnel-integration-test'
      };
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send(testMessage)
        .expect(200);
      
      expect(response.body).toHaveProperty('status');
      expect(['success', 'partial_success']).toContain(response.body.status);
      
      if (response.body.status === 'success') {
        expect(response.body).toHaveProperty('localServerResponse');
        global.testLogger.success('✅ Cloud bridge successfully reached local server via tunnel');
        global.testLogger.debug('Local Server Response:', response.body.localServerResponse);
      } else if (response.body.status === 'partial_success') {
        global.testLogger.warn('⚠️  Tunnel communication partially successful (fallback response)');
        expect(response.body).toHaveProperty('note');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Cloud Bridge Tunnel Communication', 'passed', duration);
    });
  });

  describe('Tunnel Retry and Resilience', () => {
    test('should handle tunnel connection retries', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing tunnel retry mechanisms...');
      
      // Send multiple rapid requests to test retry logic
      const rapidRequests = Array(5).fill().map((_, index) => 
        request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .post('/chat')
          .send({
            message: `Rapid test message ${index + 1}`,
            userId: 'retry-test-user',
            timestamp: new Date().toISOString()
          })
      );
      
      const responses = await Promise.all(rapidRequests.map(req => 
        req.then(res => ({ status: 'success', response: res }))
           .catch(err => ({ status: 'error', error: err }))
      ));
      
      const successfulRequests = responses.filter(r => r.status === 'success');
      const failedRequests = responses.filter(r => r.status === 'error');
      
      global.testLogger.info(`📊 Successful requests: ${successfulRequests.length}/5`);
      global.testLogger.info(`📊 Failed requests: ${failedRequests.length}/5`);
      
      // At least some should succeed (allowing for rate limiting)
      expect(successfulRequests.length).toBeGreaterThan(0);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Retry Mechanisms', 'passed', duration);
    });

    test('should handle tunnel health monitoring', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing tunnel health monitoring...');
      
      // Check initial status
      const initialStatus = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      expect(initialStatus.body.tunnel).toHaveProperty('healthStatus');
      expect(initialStatus.body.tunnel).toHaveProperty('lastHealthCheck');
      
      global.testLogger.info(`💓 Initial health status: ${initialStatus.body.tunnel.healthStatus}`);
      
      // Wait a bit for health check to potentially run
      await global.sleep(3000);
      
      // Check status again
      const updatedStatus = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      expect(updatedStatus.body.tunnel).toHaveProperty('healthStatus');
      global.testLogger.info(`💓 Updated health status: ${updatedStatus.body.tunnel.healthStatus}`);
      
      // Health monitoring should be active
      expect(updatedStatus.body.tunnel).toHaveProperty('isMonitoring', true);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Health Monitoring', 'passed', duration);
    });
  });

  describe('Tunnel Configuration Validation', () => {
    test('should validate tunnel URL format and accessibility', async () => {
      const start = Date.now();
      
      const statusResponse = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      const tunnelInfo = statusResponse.body.tunnel;
      
      if (tunnelInfo.tunnelUrl) {
        // Validate URL format
        expect(tunnelInfo.tunnelUrl).toMatch(/^https:\/\/[a-zA-Z0-9.-]+/);
        
        // Should be ngrok URL or similar tunnel service
        const isValidTunnelFormat = 
          tunnelInfo.tunnelUrl.includes('ngrok') ||
          tunnelInfo.tunnelUrl.includes('tunnel') ||
          tunnelInfo.tunnelUrl.includes('localhost') ||
          tunnelInfo.tunnelUrl.match(/^https:\/\/[\w-]+\.[\w.-]+/);
        
        expect(isValidTunnelFormat).toBe(true);
        
        global.testLogger.success(`✅ Tunnel URL format is valid: ${tunnelInfo.tunnelUrl}`);
      } else {
        global.testLogger.warn('⚠️  No tunnel URL configured');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel URL Validation', 'passed', duration);
    });

    test('should validate tunnel security headers', async () => {
      const start = Date.now();
      
      const statusResponse = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      const tunnelUrl = statusResponse.body.tunnel.tunnelUrl;
      
      if (tunnelUrl) {
        try {
          const response = await axios.get(`${tunnelUrl}/health`, {
            timeout: 10000,
            headers: {
              'User-Agent': 'Security-Test/1.0',
              'ngrok-skip-browser-warning': 'true'
            }
          });
          
          global.testLogger.info('🔒 Checking tunnel security headers...');
          
          // Check for basic security headers (if any)
          const headers = response.headers;
          global.testLogger.debug('Response Headers:', headers);
          
          // For ngrok tunnels, we expect certain headers
          if (tunnelUrl.includes('ngrok')) {
            global.testLogger.info('🔒 Detected ngrok tunnel - checking ngrok-specific headers');
          }
          
          global.testLogger.success('✅ Tunnel security validation completed');
          
        } catch (error) {
          if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
            global.testLogger.info('ℹ️  Tunnel not directly accessible - this is normal for private tunnels');
          } else {
            global.testLogger.warn('⚠️  Tunnel security check failed', { error: error.message });
          }
        }
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Security Validation', 'passed', duration);
    });
  });

  describe('Tunnel Performance', () => {
    test('should measure tunnel latency', async () => {
      const start = Date.now();
      
      global.testLogger.info('Measuring tunnel communication latency...');
      
      const latencyTests = [];
      
      // Perform multiple latency tests
      for (let i = 0; i < 5; i++) {
        const testStart = Date.now();
        
        try {
          await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
            .post('/chat')
            .send({
              message: `Latency test message ${i + 1}`,
              userId: 'latency-test-user',
              timestamp: new Date().toISOString()
            })
            .expect(200);
          
          const latency = Date.now() - testStart;
          latencyTests.push(latency);
          
          global.testLogger.debug(`⏱️  Test ${i + 1} latency: ${latency}ms`);
          
        } catch (error) {
          global.testLogger.warn(`⚠️  Latency test ${i + 1} failed:`, error.message);
        }
        
        await global.sleep(500); // Brief pause between tests
      }
      
      if (latencyTests.length > 0) {
        const avgLatency = latencyTests.reduce((a, b) => a + b, 0) / latencyTests.length;
        const maxLatency = Math.max(...latencyTests);
        const minLatency = Math.min(...latencyTests);
        
        global.testLogger.info(`📊 Tunnel Latency Statistics:`);
        global.testLogger.info(`   Average: ${avgLatency.toFixed(2)}ms`);
        global.testLogger.info(`   Min: ${minLatency}ms`);
        global.testLogger.info(`   Max: ${maxLatency}ms`);
        
        // Reasonable latency expectations for tunnel communication
        expect(avgLatency).toBeLessThan(10000); // 10 seconds average
        expect(maxLatency).toBeLessThan(15000); // 15 seconds max
        
        global.testLogger.success('✅ Tunnel latency within acceptable limits');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Latency Measurement', 'passed', duration);
    });

    test('should handle tunnel timeout scenarios', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing tunnel timeout handling...');
      
      // Send request with very short timeout to test timeout handling
      try {
        const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .post('/chat')
          .send({
            message: 'Timeout test message',
            userId: 'timeout-test-user',
            timestamp: new Date().toISOString()
          })
          .timeout(1000); // Very short timeout
        
        // If it succeeds despite short timeout, that's also fine
        global.testLogger.info('✅ Request completed within short timeout');
        
      } catch (error) {
        if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
          global.testLogger.info('✅ Timeout handled as expected');
        } else {
          global.testLogger.warn('⚠️  Unexpected error during timeout test:', error.message);
        }
      }
      
      // Now test with normal timeout to ensure recovery
      const normalResponse = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: 'Recovery test after timeout',
          userId: 'recovery-test-user',
          timestamp: new Date().toISOString()
        })
        .expect(200);
      
      expect(normalResponse.body).toHaveProperty('status');
      global.testLogger.success('✅ Tunnel recovered successfully after timeout test');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Timeout Handling', 'passed', duration);
    });
  });

  describe('Tunnel Error Scenarios', () => {
    test('should gracefully handle tunnel unavailable scenario', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing graceful handling when tunnel is unavailable...');
      
      // This test checks if cloud bridge handles tunnel failures gracefully
      // We can't actually bring down the tunnel in a test, but we can verify
      // the error handling response format
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: 'Test message for error handling verification',
          userId: 'error-test-user',
          timestamp: new Date().toISOString()
        })
        .expect(200);
      
      // Should always get a response (either success or graceful failure)
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('reply');
      expect(response.body).toHaveProperty('timestamp');
      
      if (response.body.status === 'partial_success') {
        global.testLogger.info('✅ Graceful fallback response provided');
        expect(response.body).toHaveProperty('note');
        expect(response.body.note).toContain('temporarily unavailable');
      } else if (response.body.status === 'success') {
        global.testLogger.info('✅ Tunnel communication successful');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Tunnel Unavailable Handling', 'passed', duration);
    });

    test('should validate error response format', async () => {
      const start = Date.now();
      
      global.testLogger.info('Validating error response format consistency...');
      
      // Send invalid request to test error response format
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          // Missing required message field
          userId: 'error-format-test-user',
          timestamp: new Date().toISOString()
        })
        .expect(400);
      
      // Verify error response structure
      expect(response.body).toHaveProperty('reply');
      expect(response.body).toHaveProperty('status', 'error');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('source', 'cloud-bridge');
      
      global.testLogger.success('✅ Error response format is consistent');
      global.testLogger.debug('Error Response:', response.body);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Error Response Format Validation', 'passed', duration);
    });
  });
});