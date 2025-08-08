/**
 * Performance Tests - Response Time Analysis
 * Detailed response time testing and analysis
 */

const request = require('supertest');
const { chromium } = require('playwright');

describe('Performance Tests - Response Time Analysis', () => {
  let browser;
  let page;

  beforeAll(async () => {
    global.testLogger.setSuite('Response Time Analysis Performance Tests');
    browser = await chromium.launch({ 
      headless: process.env.HEADLESS !== 'false'
    });
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
  });

  describe('API Response Time Testing', () => {
    test('should measure baseline API response times', async () => {
      const start = Date.now();
      
      global.testLogger.info('Measuring baseline API response times...');
      
      const endpoints = [
        { path: '/health', method: 'GET', description: 'Health check' },
        { path: '/status', method: 'GET', description: 'Status endpoint' }
      ];
      
      const baselineResults = [];
      
      // Test each endpoint multiple times for accurate baseline
      for (const endpoint of endpoints) {
        global.testLogger.info(`Testing ${endpoint.description}...`);
        
        const endpointResults = [];
        
        for (let i = 0; i < 10; i++) {
          const requestStart = Date.now();
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
              [endpoint.method.toLowerCase()](endpoint.path)
              .expect(200);
            
            const responseTime = Date.now() - requestStart;
            
            endpointResults.push({
              attempt: i + 1,
              success: true,
              responseTime: responseTime,
              statusCode: response.status
            });
            
          } catch (error) {
            const responseTime = Date.now() - requestStart;
            
            endpointResults.push({
              attempt: i + 1,
              success: false,
              responseTime: responseTime,
              error: error.message
            });
          }
          
          await global.sleep(100); // Brief pause between requests
        }
        
        // Analyze endpoint results
        const successful = endpointResults.filter(r => r.success);
        const avgResponseTime = successful.reduce((sum, r) => sum + r.responseTime, 0) / successful.length;
        const minResponseTime = Math.min(...successful.map(r => r.responseTime));
        const maxResponseTime = Math.max(...successful.map(r => r.responseTime));
        const medianResponseTime = this.calculateMedian(successful.map(r => r.responseTime));
        
        baselineResults.push({
          endpoint: endpoint.description,
          path: endpoint.path,
          attempts: endpointResults.length,
          successful: successful.length,
          avgResponseTime: avgResponseTime,
          minResponseTime: minResponseTime,
          maxResponseTime: maxResponseTime,
          medianResponseTime: medianResponseTime
        });
        
        global.testLogger.info(`   ${endpoint.description} results:`);
        global.testLogger.info(`     Average: ${avgResponseTime.toFixed(1)}ms`);
        global.testLogger.info(`     Min: ${minResponseTime}ms`);
        global.testLogger.info(`     Max: ${maxResponseTime}ms`);
        global.testLogger.info(`     Median: ${medianResponseTime}ms`);
      }
      
      // Performance assertions
      baselineResults.forEach(result => {
        expect(result.successful).toBe(10); // All requests should succeed
        expect(result.avgResponseTime).toBeLessThan(2000); // Under 2 seconds average
      });
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Baseline API Response Times', 'passed', duration);
    });

    test('should measure chat endpoint response times', async () => {
      const start = Date.now();
      
      global.testLogger.info('Measuring chat endpoint response times...');
      
      const testScenarios = [
        { message: 'Hello', description: 'Short message' },
        { message: 'What are the best climbing techniques for beginners?', description: 'Medium message' },
        { message: 'I need detailed information about advanced climbing techniques, safety protocols, equipment recommendations, and training schedules for improving my skills.', description: 'Long message' },
        { message: '🧗‍♂️ Testing with emojis and special chars: @#$%^&*()', description: 'Special characters' }
      ];
      
      const chatResults = [];
      
      for (const scenario of testScenarios) {
        global.testLogger.info(`Testing ${scenario.description}...`);
        
        const scenarioResults = [];
        
        // Test each scenario multiple times
        for (let i = 0; i < 5; i++) {
          const requestStart = Date.now();
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
              .post('/chat')
              .send({
                message: scenario.message,
                userId: `response-time-test-${i}`,
                timestamp: new Date().toISOString(),
                source: 'response-time-test'
              })
              .timeout(15000);
            
            const responseTime = Date.now() - requestStart;
            
            scenarioResults.push({
              attempt: i + 1,
              success: true,
              responseTime: responseTime,
              messageLength: scenario.message.length,
              status: response.body.status
            });
            
          } catch (error) {
            const responseTime = Date.now() - requestStart;
            
            scenarioResults.push({
              attempt: i + 1,
              success: false,
              responseTime: responseTime,
              messageLength: scenario.message.length,
              error: error.message
            });
          }
          
          await global.sleep(200); // Pause between attempts
        }
        
        // Analyze scenario results
        const successful = scenarioResults.filter(r => r.success);
        
        if (successful.length > 0) {
          const avgResponseTime = successful.reduce((sum, r) => sum + r.responseTime, 0) / successful.length;
          const minResponseTime = Math.min(...successful.map(r => r.responseTime));
          const maxResponseTime = Math.max(...successful.map(r => r.responseTime));
          const p95ResponseTime = this.calculatePercentile(successful.map(r => r.responseTime), 95);
          
          chatResults.push({
            scenario: scenario.description,
            messageLength: scenario.message.length,
            successful: successful.length,
            avgResponseTime: avgResponseTime,
            minResponseTime: minResponseTime,
            maxResponseTime: maxResponseTime,
            p95ResponseTime: p95ResponseTime
          });
          
          global.testLogger.info(`   ${scenario.description} (${scenario.message.length} chars):`);
          global.testLogger.info(`     Average: ${avgResponseTime.toFixed(1)}ms`);
          global.testLogger.info(`     Min: ${minResponseTime}ms`);
          global.testLogger.info(`     Max: ${maxResponseTime}ms`);
          global.testLogger.info(`     95th percentile: ${p95ResponseTime}ms`);
        }
      }
      
      // Analyze correlation between message length and response time
      const lengths = chatResults.map(r => r.messageLength);
      const avgTimes = chatResults.map(r => r.avgResponseTime);
      const correlation = this.calculateCorrelation(lengths, avgTimes);
      
      global.testLogger.info(`📊 Message length vs response time correlation: ${correlation.toFixed(3)}`);
      
      // Performance assertions
      chatResults.forEach(result => {
        expect(result.successful).toBeGreaterThan(3); // Most attempts should succeed
        expect(result.avgResponseTime).toBeLessThan(10000); // Under 10 seconds average
        expect(result.p95ResponseTime).toBeLessThan(15000); // 95th percentile under 15 seconds
      });
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Chat Endpoint Response Times', 'passed', duration);
    });

    test('should measure response time consistency', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing response time consistency...');
      
      const consistencyTest = {
        message: 'Consistency test message',
        attempts: 20
      };
      
      const responseTimes = [];
      
      for (let i = 0; i < consistencyTest.attempts; i++) {
        const requestStart = Date.now();
        
        try {
          const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
            .post('/chat')
            .send({
              message: consistencyTest.message,
              userId: `consistency-test-${i}`,
              timestamp: new Date().toISOString(),
              source: 'consistency-test'
            })
            .timeout(12000);
          
          const responseTime = Date.now() - requestStart;
          responseTimes.push(responseTime);
          
          global.testLogger.debug(`Attempt ${i + 1}: ${responseTime}ms`);
          
        } catch (error) {
          global.testLogger.warn(`Attempt ${i + 1} failed: ${error.message}`);
        }
        
        await global.sleep(250); // Quarter second between requests
      }
      
      if (responseTimes.length > 0) {
        // Calculate consistency metrics
        const avgResponseTime = responseTimes.reduce((a, b) => a + b) / responseTimes.length;
        const variance = responseTimes.reduce((sum, time) => 
          sum + Math.pow(time - avgResponseTime, 2), 0) / responseTimes.length;
        const standardDeviation = Math.sqrt(variance);
        const coefficientOfVariation = (standardDeviation / avgResponseTime) * 100;
        
        const minTime = Math.min(...responseTimes);
        const maxTime = Math.max(...responseTimes);
        const range = maxTime - minTime;
        
        global.testLogger.info('📊 RESPONSE TIME CONSISTENCY:');
        global.testLogger.info(`   Successful requests: ${responseTimes.length}/${consistencyTest.attempts}`);
        global.testLogger.info(`   Average: ${avgResponseTime.toFixed(1)}ms`);
        global.testLogger.info(`   Standard deviation: ${standardDeviation.toFixed(1)}ms`);
        global.testLogger.info(`   Coefficient of variation: ${coefficientOfVariation.toFixed(1)}%`);
        global.testLogger.info(`   Range: ${minTime}ms - ${maxTime}ms (${range}ms)`);
        
        // Consistency assertions
        expect(coefficientOfVariation).toBeLessThan(100); // Less than 100% variation
        expect(range).toBeLessThan(avgResponseTime * 3); // Range less than 3x average
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Response Time Consistency', 'passed', duration);
    });
  });

  describe('End-to-End Response Time Testing', () => {
    test('should measure complete widget-to-server response times', async () => {
      const start = Date.now();
      
      global.testLogger.info('Measuring end-to-end widget response times...');
      
      const context = await browser.newContext();
      const page = await context.newPage();
      
      // Set up performance monitoring
      const performanceMetrics = [];
      
      page.on('response', response => {
        if (response.url().includes('/chat')) {
          const timing = response.timing();
          performanceMetrics.push({
            url: response.url(),
            status: response.status(),
            timing: timing
          });
        }
      });
      
      // Load test widget
      const widgetHtml = `
<!DOCTYPE html>
<html>
<head><title>E2E Response Time Test</title></head>
<body>
    <div id="climbing-chat-widget">
        <button id="chat-toggle">Chat</button>
        <div id="chat-container" aria-hidden="true">
            <div id="chat-messages"></div>
            <form id="chat-form">
                <input id="chat-input" type="text" />
                <button id="send-button" type="submit">Send</button>
            </form>
            <div id="response-times"></div>
        </div>
    </div>
    
    <script>
        let responseTimes = [];
        
        document.getElementById('chat-toggle').onclick = function() {
            const container = document.getElementById('chat-container');
            const isHidden = container.getAttribute('aria-hidden') === 'true';
            container.setAttribute('aria-hidden', !isHidden);
        };
        
        document.getElementById('chat-form').onsubmit = async function(e) {
            e.preventDefault();
            const input = document.getElementById('chat-input');
            const message = input.value.trim();
            if (!message) return;
            
            const startTime = performance.now();
            
            try {
                const response = await fetch('${global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE}/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        message: message,
                        userId: 'widget-e2e-test',
                        timestamp: new Date().toISOString()
                    })
                });
                
                const endTime = performance.now();
                const responseTime = endTime - startTime;
                
                responseTimes.push({
                    message: message,
                    responseTime: responseTime,
                    status: response.status,
                    timestamp: Date.now()
                });
                
                // Display in widget
                const display = document.getElementById('response-times');
                display.innerHTML = 'Last response: ' + Math.round(responseTime) + 'ms';
                
                input.value = '';
                
            } catch (error) {
                console.error('Request failed:', error);
            }
        };
        
        // Expose for testing
        window.getResponseTimes = () => responseTimes;
        window.sendTestMessage = (message) => {
            document.getElementById('chat-input').value = message;
            document.getElementById('chat-form').dispatchEvent(new Event('submit'));
        };
    </script>
</body>
</html>`;

      await page.setContent(widgetHtml);
      await page.waitForTimeout(500);
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      // Send test messages and measure response times
      const testMessages = [
        'Quick test',
        'Medium length test message',
        'Longer test message with more content to analyze response times',
        'Final test message'
      ];
      
      for (let i = 0; i < testMessages.length; i++) {
        global.testLogger.info(`Sending test message ${i + 1}...`);
        
        const messageStart = Date.now();
        
        // Send message via widget
        await page.evaluate((msg) => {
          window.sendTestMessage(msg);
        }, testMessages[i]);
        
        // Wait for response
        await page.waitForTimeout(5000);
        
        const totalTime = Date.now() - messageStart;
        global.testLogger.info(`   Total time for message ${i + 1}: ${totalTime}ms`);
        
        await global.sleep(1000); // Pause between messages
      }
      
      // Get widget-measured response times
      const widgetResponseTimes = await page.evaluate(() => {
        return window.getResponseTimes();
      });
      
      await context.close();
      
      // Analyze end-to-end performance
      if (widgetResponseTimes.length > 0) {
        const avgE2ETime = widgetResponseTimes.reduce((sum, r) => sum + r.responseTime, 0) / widgetResponseTimes.length;
        const minE2ETime = Math.min(...widgetResponseTimes.map(r => r.responseTime));
        const maxE2ETime = Math.max(...widgetResponseTimes.map(r => r.responseTime));
        
        global.testLogger.info('📊 END-TO-END RESPONSE TIMES:');
        global.testLogger.info(`   Messages tested: ${widgetResponseTimes.length}`);
        global.testLogger.info(`   Average E2E time: ${avgE2ETime.toFixed(1)}ms`);
        global.testLogger.info(`   Min E2E time: ${minE2ETime.toFixed(1)}ms`);
        global.testLogger.info(`   Max E2E time: ${maxE2ETime.toFixed(1)}ms`);
        
        // Performance assertions
        expect(widgetResponseTimes.length).toBeGreaterThan(0);
        expect(avgE2ETime).toBeLessThan(12000); // Under 12 seconds average E2E
      }
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Widget E2E Response Times', 'passed', duration);
    });

    test('should measure response time under different network conditions', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing response times under different network conditions...');
      
      const context = await browser.newContext();
      const page = await context.newPage();
      const client = await page.context().newCDPSession(page);
      
      await client.send('Network.enable');
      
      const networkConditions = [
        { name: 'Fast 3G', downloadThroughput: 1600000, uploadThroughput: 750000, latency: 150 },
        { name: 'Slow 3G', downloadThroughput: 500000, uploadThroughput: 500000, latency: 300 },
        { name: 'Good WiFi', downloadThroughput: 10000000, uploadThroughput: 5000000, latency: 50 }
      ];
      
      const networkResults = [];
      
      for (const condition of networkConditions) {
        global.testLogger.info(`Testing with ${condition.name}...`);
        
        // Apply network throttling
        await client.send('Network.emulateNetworkConditions', {
          offline: false,
          downloadThroughput: condition.downloadThroughput,
          uploadThroughput: condition.uploadThroughput,
          latency: condition.latency
        });
        
        // Set up simple test page
        await page.setContent(`
          <script>
            async function testNetworkCondition() {
              const start = performance.now();
              
              try {
                const response = await fetch('${global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE}/chat', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    message: 'Network condition test for ${condition.name}',
                    userId: 'network-test',
                    timestamp: new Date().toISOString()
                  })
                });
                
                const end = performance.now();
                return {
                  success: true,
                  responseTime: end - start,
                  status: response.status
                };
              } catch (error) {
                const end = performance.now();
                return {
                  success: false,
                  responseTime: end - start,
                  error: error.message
                };
              }
            }
            
            window.testNetworkCondition = testNetworkCondition;
          </script>
        `);
        
        await page.waitForTimeout(1000); // Let throttling take effect
        
        // Test multiple times for this network condition
        const conditionResults = [];
        
        for (let i = 0; i < 3; i++) {
          const result = await page.evaluate(() => window.testNetworkCondition());
          conditionResults.push(result);
          
          global.testLogger.debug(`   ${condition.name} attempt ${i + 1}: ${result.responseTime?.toFixed(1)}ms`);
          
          await page.waitForTimeout(2000); // Pause between attempts
        }
        
        // Analyze condition results
        const successful = conditionResults.filter(r => r.success);
        
        if (successful.length > 0) {
          const avgTime = successful.reduce((sum, r) => sum + r.responseTime, 0) / successful.length;
          
          networkResults.push({
            condition: condition.name,
            latency: condition.latency,
            downloadThroughput: condition.downloadThroughput,
            successful: successful.length,
            avgResponseTime: avgTime
          });
          
          global.testLogger.info(`   ${condition.name} average: ${avgTime.toFixed(1)}ms`);
        }
      }
      
      // Disable throttling
      await client.send('Network.emulateNetworkConditions', {
        offline: false,
        downloadThroughput: -1,
        uploadThroughput: -1,
        latency: 0
      });
      
      await context.close();
      
      // Analyze network impact
      global.testLogger.info('📊 NETWORK CONDITIONS IMPACT:');
      networkResults.forEach(result => {
        global.testLogger.info(`   ${result.condition}: ${result.avgResponseTime.toFixed(1)}ms avg`);
      });
      
      // Performance assertions
      networkResults.forEach(result => {
        expect(result.successful).toBeGreaterThan(0);
        expect(result.avgResponseTime).toBeLessThan(20000); // Under 20 seconds even on slow networks
      });
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Network Conditions Response Times', 'passed', duration);
    });
  });

  // Helper methods
  calculateMedian(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  calculatePercentile(values, percentile) {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[index];
  }

  calculateCorrelation(x, y) {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b);
    const sumY = y.reduce((a, b) => a + b);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);
    
    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    
    return denominator === 0 ? 0 : numerator / denominator;
  }
});