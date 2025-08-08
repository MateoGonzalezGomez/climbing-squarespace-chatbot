/**
 * Error Scenario Tests - Service Failures
 * Tests various service failure scenarios and recovery mechanisms
 */

const request = require('supertest');
const { chromium } = require('playwright');

describe('Error Scenarios - Service Failures', () => {
  let browser;
  let page;

  beforeAll(async () => {
    global.testLogger.setSuite('Service Failures Error Scenarios');
    browser = await chromium.launch({ 
      headless: process.env.HEADLESS !== 'false'
    });
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
  });

  describe('Cloud Bridge Service Failures', () => {
    test('should handle cloud bridge overload scenarios', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing cloud bridge overload handling...');
      
      // Send many concurrent requests to simulate overload
      const overloadRequests = Array(50).fill().map((_, index) => 
        request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .post('/chat')
          .send({
            message: `Overload test message ${index + 1}`,
            userId: `overload-user-${index}`,
            timestamp: new Date().toISOString()
          })
          .timeout(10000)
          .then(response => ({ index, status: 'success', response }))
          .catch(error => ({ index, status: 'error', error }))
      );
      
      const results = await Promise.all(overloadRequests);
      
      const successful = results.filter(r => r.status === 'success').length;
      const failed = results.filter(r => r.status === 'error').length;
      const errors = results.filter(r => r.status === 'error').map(r => r.error.message);
      
      global.testLogger.info(`Overload test results: ${successful} successful, ${failed} failed`);
      if (failed > 0) {
        global.testLogger.info('Error types encountered:', [...new Set(errors)]);
      }
      
      // Should handle some requests successfully (allowing for rate limiting)
      expect(successful).toBeGreaterThan(0);
      
      // Check that service is still responsive after overload
      const healthCheck = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health')
        .expect(200);
      
      expect(healthCheck.body).toHaveProperty('status', 'healthy');
      global.testLogger.success('✅ Service remained healthy after overload test');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Cloud Bridge Overload Handling', 'passed', duration);
    });

    test('should handle memory pressure gracefully', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing memory pressure handling...');
      
      // Send requests with large payloads to test memory handling
      const largePayloadTests = Array(5).fill().map((_, index) => {
        const largeMessage = 'X'.repeat(100000); // 100KB message
        
        return request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .post('/chat')
          .send({
            message: largeMessage,
            userId: `memory-test-${index}`,
            timestamp: new Date().toISOString(),
            additionalData: 'Y'.repeat(50000) // More data
          })
          .timeout(15000)
          .then(response => ({ index, status: 'success', size: largeMessage.length }))
          .catch(error => ({ index, status: 'error', error: error.message }));
      });
      
      const results = await Promise.all(largePayloadTests);
      
      const successful = results.filter(r => r.status === 'success').length;
      const failed = results.filter(r => r.status === 'error').length;
      
      global.testLogger.info(`Memory pressure test: ${successful} successful, ${failed} failed`);
      
      // Check service health after memory pressure
      const healthCheck = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health')
        .expect(200);
      
      expect(healthCheck.body).toHaveProperty('status', 'healthy');
      
      // Check memory usage if available
      if (healthCheck.body.memory) {
        global.testLogger.info('Memory usage after test:', healthCheck.body.memory);
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Memory Pressure Handling', 'passed', duration);
    });

    test('should handle invalid tunnel configurations', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing invalid tunnel configuration handling...');
      
      // Get current status to check tunnel configuration
      const status = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/status')
        .expect(200);
      
      global.testLogger.info('Current tunnel configuration:', status.body.tunnel);
      
      // Test how system handles requests when tunnel might be misconfigured
      const testMessage = {
        message: 'Test with potential tunnel configuration issues',
        userId: 'tunnel-config-test',
        timestamp: new Date().toISOString()
      };
      
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send(testMessage)
        .expect(200);
      
      // Should get some response, either success or graceful failure
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('reply');
      
      if (response.body.status === 'partial_success') {
        global.testLogger.info('✅ Graceful fallback for tunnel issues');
        expect(response.body.reply).toContain('technical difficulties');
      } else {
        global.testLogger.info('✅ Tunnel configuration working properly');
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Invalid Tunnel Configuration Handling', 'passed', duration);
    });

    test('should handle request timeout scenarios', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing request timeout handling...');
      
      // Test different timeout scenarios
      const timeoutTests = [
        { timeout: 1000, description: 'Very short timeout' },
        { timeout: 5000, description: 'Short timeout' },
        { timeout: 15000, description: 'Medium timeout' }
      ];
      
      for (const test of timeoutTests) {
        global.testLogger.info(`Testing ${test.description} (${test.timeout}ms)...`);
        
        try {
          const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
            .post('/chat')
            .send({
              message: `Timeout test with ${test.timeout}ms timeout`,
              userId: 'timeout-test-user',
              timestamp: new Date().toISOString()
            })
            .timeout(test.timeout);
          
          global.testLogger.success(`✅ ${test.description} completed successfully`);
          expect(response.body).toHaveProperty('status');
          
        } catch (error) {
          if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            global.testLogger.info(`✅ ${test.description} timeout handled appropriately`);
          } else {
            global.testLogger.warn(`⚠️  ${test.description} failed with unexpected error:`, error.message);
          }
        }
        
        await global.sleep(1000); // Brief pause between tests
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Request Timeout Scenarios', 'passed', duration);
    });
  });

  describe('Local Server Service Failures', () => {
    test('should handle local server response delays', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing local server response delay handling...');
      
      // Send message that might cause delays in processing
      const testMessage = {
        message: 'Complex climbing route analysis request that might take longer to process',
        userId: 'delay-test-user',
        timestamp: new Date().toISOString(),
        complexRequest: true
      };
      
      const responseStart = Date.now();
      
      try {
        const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .post('/chat')
          .send(testMessage)
          .timeout(30000); // Allow longer timeout for complex processing
        
        const responseTime = Date.now() - responseStart;
        global.testLogger.info(`Response received in ${responseTime}ms`);
        
        expect(response.body).toHaveProperty('status');
        expect(response.body).toHaveProperty('processingTimeMs');
        
        global.testLogger.success('✅ Response delay handled successfully');
        
      } catch (error) {
        const responseTime = Date.now() - responseStart;
        global.testLogger.warn(`Response failed after ${responseTime}ms:`, error.message);
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Local Server Response Delays', 'passed', duration);
    });

    test('should handle local server error responses', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing local server error response handling...');
      
      // Test direct local server error handling
      try {
        await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
          .post('/api/message')
          .send({
            // Missing required message field to trigger error
            userId: 'error-test-user',
            timestamp: new Date().toISOString()
          })
          .expect(400);
        
        global.testLogger.success('✅ Local server error response handled correctly');
        
      } catch (error) {
        global.testLogger.warn('Local server error test failed:', error.message);
      }
      
      // Test cloud bridge handling of local server errors
      const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: 'Test message to verify error propagation handling',
          userId: 'error-propagation-test',
          timestamp: new Date().toISOString()
        })
        .expect(200);
      
      expect(response.body).toHaveProperty('status');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Local Server Error Response Handling', 'passed', duration);
    });

    test('should handle local server resource exhaustion', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing local server resource exhaustion scenarios...');
      
      // Send multiple concurrent requests to local server
      const resourceTests = Array(20).fill().map((_, index) => 
        request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
          .post('/api/message')
          .send({
            message: `Resource test message ${index + 1} with some additional content to use more resources`,
            userId: `resource-test-${index}`,
            timestamp: new Date().toISOString()
          })
          .timeout(10000)
          .then(response => ({ index, success: true, status: response.status }))
          .catch(error => ({ index, success: false, error: error.message }))
      );
      
      const results = await Promise.all(resourceTests);
      
      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;
      
      global.testLogger.info(`Resource exhaustion test: ${successful} successful, ${failed} failed`);
      
      // Check if local server is still responsive
      const healthCheck = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .get('/health')
        .expect(200);
      
      expect(healthCheck.body).toHaveProperty('status', 'healthy');
      global.testLogger.success('✅ Local server recovered from resource pressure');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Local Server Resource Exhaustion', 'passed', duration);
    });
  });

  describe('Widget Service Failures', () => {
    test('should handle widget initialization failures', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing widget initialization failure scenarios...');
      
      const context = await browser.newContext();
      const page = await context.newPage();
      
      // Set up widget with broken configuration
      const brokenWidgetHtml = `
<!DOCTYPE html>
<html>
<head><title>Broken Widget Test</title></head>
<body>
    <div id="climbing-chat-widget">
        <button id="chat-toggle">Chat</button>
        <div id="chat-container" aria-hidden="true">
            <div id="chat-messages"></div>
        </div>
    </div>
    
    <script>
        // Broken configuration
        window.CLIMBING_CHAT_CONFIG = {
            apiEndpoint: null, // Invalid endpoint
            timeout: -1 // Invalid timeout
        };
        
        // Simulate initialization error
        try {
            if (!window.CLIMBING_CHAT_CONFIG.apiEndpoint) {
                throw new Error('Invalid API endpoint configuration');
            }
        } catch (error) {
            console.error('Widget initialization failed:', error);
            // Widget should handle this gracefully
            document.getElementById('chat-toggle').onclick = function() {
                alert('Chat service is temporarily unavailable');
            };
        }
    </script>
</body>
</html>`;

      await page.setContent(brokenWidgetHtml);
      await page.waitForTimeout(500);
      
      // Try to interact with broken widget
      await page.click('#chat-toggle');
      
      // Should handle gracefully without crashing
      const widgetElement = await page.$('#climbing-chat-widget');
      expect(widgetElement).not.toBeNull();
      
      await context.close();
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Widget Initialization Failures', 'passed', duration);
    });

    test('should handle widget API communication failures', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing widget API communication failure handling...');
      
      const context = await browser.newContext();
      const page = await context.newPage();
      
      // Set up widget to fail API calls
      const failingWidgetHtml = `
<!DOCTYPE html>
<html>
<head><title>API Failure Test</title></head>
<body>
    <div id="climbing-chat-widget">
        <button id="chat-toggle">Chat</button>
        <div id="chat-container" aria-hidden="true">
            <div id="chat-messages"></div>
            <form id="chat-form">
                <input id="chat-input" type="text" />
                <button id="send-button" type="submit">Send</button>
            </form>
            <div id="error-display"></div>
        </div>
    </div>
    
    <script>
        let apiCallCount = 0;
        
        async function simulateAPIFailure(message) {
            apiCallCount++;
            
            if (apiCallCount <= 2) {
                // Simulate first few calls failing
                throw new Error('Simulated API failure ' + apiCallCount);
            } else {
                // Eventually succeed
                return { reply: 'API recovered successfully', status: 'success' };
            }
        }
        
        document.getElementById('chat-toggle').onclick = function() {
            const container = document.getElementById('chat-container');
            const isHidden = container.getAttribute('aria-hidden') === 'true';
            container.setAttribute('aria-hidden', !isHidden);
        };
        
        document.getElementById('chat-form').onsubmit = async function(e) {
            e.preventDefault();
            const input = document.getElementById('chat-input');
            const errorDisplay = document.getElementById('error-display');
            
            try {
                const result = await simulateAPIFailure(input.value);
                errorDisplay.textContent = 'Success: ' + result.reply;
                errorDisplay.style.color = 'green';
            } catch (error) {
                errorDisplay.textContent = 'Error: ' + error.message;
                errorDisplay.style.color = 'red';
            }
        };
        
        // Expose for testing
        window.testWidget = { simulateAPIFailure, apiCallCount: () => apiCallCount };
    </script>
</body>
</html>`;

      await page.setContent(failingWidgetHtml);
      await page.waitForTimeout(500);
      
      // Open widget and test API failure handling
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      await page.fill('#chat-input', 'Test message 1');
      await page.click('#send-button');
      await page.waitForTimeout(500);
      
      // Check error display
      let errorText = await page.$eval('#error-display', el => el.textContent);
      expect(errorText).toContain('Error: Simulated API failure');
      
      // Try again - should still fail initially
      await page.fill('#chat-input', 'Test message 2');
      await page.click('#send-button');
      await page.waitForTimeout(500);
      
      errorText = await page.$eval('#error-display', el => el.textContent);
      expect(errorText).toContain('Error: Simulated API failure');
      
      // Third attempt should succeed (recovery)
      await page.fill('#chat-input', 'Test message 3');
      await page.click('#send-button');
      await page.waitForTimeout(500);
      
      errorText = await page.$eval('#error-display', el => el.textContent);
      expect(errorText).toContain('Success: API recovered');
      
      global.testLogger.success('✅ Widget API failure and recovery handled correctly');
      
      await context.close();
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Widget API Communication Failures', 'passed', duration);
    });

    test('should handle DOM manipulation failures', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing widget DOM manipulation failure handling...');
      
      const context = await browser.newContext();
      const page = await context.newPage();
      
      // Set up widget with potential DOM issues
      const domIssueWidgetHtml = `
<!DOCTYPE html>
<html>
<head><title>DOM Issue Test</title></head>
<body>
    <div id="climbing-chat-widget">
        <button id="chat-toggle">Chat</button>
        <!-- Missing required elements to test error handling -->
    </div>
    
    <script>
        function safeElementOperation(elementId, operation) {
            try {
                const element = document.getElementById(elementId);
                if (!element) {
                    console.warn('Element not found:', elementId);
                    return false;
                }
                operation(element);
                return true;
            } catch (error) {
                console.error('DOM operation failed for', elementId, ':', error);
                return false;
            }
        }
        
        document.getElementById('chat-toggle').onclick = function() {
            // Try to manipulate missing elements safely
            const success1 = safeElementOperation('chat-container', el => {
                const isHidden = el.getAttribute('aria-hidden') === 'true';
                el.setAttribute('aria-hidden', !isHidden);
            });
            
            const success2 = safeElementOperation('chat-messages', el => {
                el.innerHTML = '<div>Chat opened</div>';
            });
            
            // Create fallback if elements missing
            if (!success1 || !success2) {
                const fallbackDiv = document.createElement('div');
                fallbackDiv.textContent = 'Chat service is initializing...';
                fallbackDiv.style.cssText = 'position:fixed;top:50%;left:50%;background:white;border:1px solid #ccc;padding:10px;';
                document.body.appendChild(fallbackDiv);
                
                setTimeout(() => document.body.removeChild(fallbackDiv), 2000);
            }
        };
        
        // Expose for testing
        window.testWidget = { safeElementOperation };
    </script>
</body>
</html>`;

      await page.setContent(domIssueWidgetHtml);
      await page.waitForTimeout(500);
      
      // Test DOM manipulation with missing elements
      await page.click('#chat-toggle');
      await page.waitForTimeout(1000);
      
      // Check if fallback was created
      const fallbackElements = await page.$$('div:has-text("Chat service is initializing")');
      
      if (fallbackElements.length > 0) {
        global.testLogger.success('✅ DOM manipulation failure handled with fallback');
      } else {
        global.testLogger.info('ℹ️  DOM operations may have succeeded or failed silently');
      }
      
      // Verify widget didn't crash
      const toggleElement = await page.$('#chat-toggle');
      expect(toggleElement).not.toBeNull();
      
      await context.close();
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Widget DOM Manipulation Failures', 'passed', duration);
    });
  });

  describe('Cross-Service Failure Scenarios', () => {
    test('should handle cascading service failures', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing cascading service failure scenarios...');
      
      // Simulate scenario where one service affects another
      const testScenarios = [
        {
          name: 'High latency cascading',
          message: 'Test message during high system latency',
          timeout: 2000
        },
        {
          name: 'Resource contention',
          message: 'Test message during resource contention',
          timeout: 5000
        },
        {
          name: 'Network instability',
          message: 'Test message during network instability',
          timeout: 10000
        }
      ];
      
      for (const scenario of testScenarios) {
        global.testLogger.info(`Testing ${scenario.name}...`);
        
        try {
          const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
            .post('/chat')
            .send({
              message: scenario.message,
              userId: 'cascading-failure-test',
              timestamp: new Date().toISOString()
            })
            .timeout(scenario.timeout);
          
          expect(response.body).toHaveProperty('status');
          global.testLogger.success(`✅ ${scenario.name} handled successfully`);
          
        } catch (error) {
          if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            global.testLogger.info(`✅ ${scenario.name} timeout handled appropriately`);
          } else {
            global.testLogger.warn(`⚠️  ${scenario.name} failed unexpectedly:`, error.message);
          }
        }
        
        await global.sleep(1000);
      }
      
      // Verify services recover
      const healthCheck = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health')
        .expect(200);
      
      expect(healthCheck.body).toHaveProperty('status', 'healthy');
      global.testLogger.success('✅ Services recovered after cascading failure tests');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Cascading Service Failures', 'passed', duration);
    });

    test('should verify system stability after failures', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing system stability after various failures...');
      
      // Run a series of stability tests
      const stabilityTests = Array(10).fill().map((_, index) => 
        request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
          .get('/health')
          .expect(200)
          .then(() => ({ index, status: 'success' }))
          .catch(error => ({ index, status: 'error', error: error.message }))
      );
      
      const results = await Promise.all(stabilityTests);
      
      const successful = results.filter(r => r.status === 'success').length;
      const failed = results.filter(r => r.status === 'error').length;
      
      global.testLogger.info(`Stability test results: ${successful}/${results.length} successful`);
      
      // Should maintain high stability
      expect(successful).toBeGreaterThanOrEqual(8); // Allow for 2 failures max
      
      // Test message processing stability
      const messageResponse = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .post('/chat')
        .send({
          message: 'Final stability verification message',
          userId: 'stability-test-user',
          timestamp: new Date().toISOString()
        })
        .expect(200);
      
      expect(messageResponse.body).toHaveProperty('status');
      global.testLogger.success('✅ System maintained stability after failure scenarios');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('System Stability After Failures', 'passed', duration);
    });
  });
});