/**
 * Performance Tests - Load Testing
 * Comprehensive load testing for all system components
 */

const request = require('supertest');
const { Worker } = require('worker_threads');
const path = require('path');

describe('Performance Tests - Load Testing', () => {
  beforeAll(() => {
    global.testLogger.setSuite('Load Testing Performance Tests');
  });

  describe('Single Component Load Tests', () => {
    test('should handle cloud bridge load test', async () => {
      const start = Date.now();
      
      global.testLogger.info('Starting cloud bridge load test...');
      
      const concurrentUsers = 25;
      const messagesPerUser = 4;
      const totalMessages = concurrentUsers * messagesPerUser;
      
      global.testLogger.info(`Testing with ${concurrentUsers} concurrent users, ${messagesPerUser} messages each (${totalMessages} total)`);
      
      // Create concurrent user simulations
      const userPromises = Array(concurrentUsers).fill().map(async (_, userIndex) => {
        const userResults = [];
        
        for (let msgIndex = 0; msgIndex < messagesPerUser; msgIndex++) {
          const messageStart = Date.now();
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
              .post('/chat')
              .send({
                message: `Load test message ${msgIndex + 1} from user ${userIndex + 1}`,
                userId: `load-user-${userIndex}`,
                timestamp: new Date().toISOString(),
                source: 'load-test'
              })
              .timeout(15000);
            
            const responseTime = Date.now() - messageStart;
            
            userResults.push({
              user: userIndex,
              message: msgIndex,
              success: true,
              responseTime: responseTime,
              status: response.body.status
            });
            
          } catch (error) {
            const responseTime = Date.now() - messageStart;
            
            userResults.push({
              user: userIndex,
              message: msgIndex,
              success: false,
              responseTime: responseTime,
              error: error.message
            });
          }
          
          // Small delay between messages from same user
          if (msgIndex < messagesPerUser - 1) {
            await global.sleep(100);
          }
        }
        
        return userResults;
      });
      
      // Execute all user simulations
      const allResults = await Promise.all(userPromises);
      const flatResults = allResults.flat();
      
      // Analyze results
      const successful = flatResults.filter(r => r.success).length;
      const failed = flatResults.filter(r => !r.success).length;
      const responseTimes = flatResults.filter(r => r.success).map(r => r.responseTime);
      
      const avgResponseTime = responseTimes.length > 0 
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
        : 0;
      
      const minResponseTime = responseTimes.length > 0 ? Math.min(...responseTimes) : 0;
      const maxResponseTime = responseTimes.length > 0 ? Math.max(...responseTimes) : 0;
      
      const p95ResponseTime = responseTimes.length > 0 
        ? responseTimes.sort((a, b) => a - b)[Math.floor(responseTimes.length * 0.95)]
        : 0;
      
      const duration = Date.now() - start;
      const throughput = (successful / (duration / 1000)).toFixed(2); // messages per second
      
      // Log detailed results
      global.testLogger.info('📊 LOAD TEST RESULTS:');
      global.testLogger.info(`   Total Messages: ${totalMessages}`);
      global.testLogger.info(`   Successful: ${successful} (${((successful / totalMessages) * 100).toFixed(1)}%)`);
      global.testLogger.info(`   Failed: ${failed} (${((failed / totalMessages) * 100).toFixed(1)}%)`);
      global.testLogger.info(`   Duration: ${(duration / 1000).toFixed(2)}s`);
      global.testLogger.info(`   Throughput: ${throughput} messages/sec`);
      global.testLogger.info(`   Response Times:`);
      global.testLogger.info(`     Average: ${avgResponseTime.toFixed(0)}ms`);
      global.testLogger.info(`     Min: ${minResponseTime}ms`);
      global.testLogger.info(`     Max: ${maxResponseTime}ms`);
      global.testLogger.info(`     95th percentile: ${p95ResponseTime}ms`);
      
      // Performance assertions
      expect(successful).toBeGreaterThan(totalMessages * 0.8); // At least 80% success rate
      expect(avgResponseTime).toBeLessThan(10000); // Average under 10 seconds
      expect(p95ResponseTime).toBeLessThan(20000); // 95th percentile under 20 seconds
      
      global.testLogger.recordTestResult('Cloud Bridge Load Test', 'passed', duration);
    });

    test('should handle local server load test', async () => {
      const start = Date.now();
      
      global.testLogger.info('Starting local server load test...');
      
      const concurrentRequests = 50;
      const batchSize = 10; // Process in batches to avoid overwhelming
      
      global.testLogger.info(`Testing with ${concurrentRequests} concurrent requests in batches of ${batchSize}`);
      
      const allResults = [];
      
      // Process requests in batches
      for (let batch = 0; batch < Math.ceil(concurrentRequests / batchSize); batch++) {
        const batchStart = batch * batchSize;
        const batchEnd = Math.min(batchStart + batchSize, concurrentRequests);
        const currentBatchSize = batchEnd - batchStart;
        
        global.testLogger.info(`Processing batch ${batch + 1}: requests ${batchStart + 1}-${batchEnd}`);
        
        const batchPromises = Array(currentBatchSize).fill().map(async (_, index) => {
          const requestIndex = batchStart + index;
          const requestStart = Date.now();
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
              .post('/api/message')
              .send({
                message: `Load test message ${requestIndex + 1} - batch ${batch + 1}`,
                userId: `load-test-user-${requestIndex}`,
                timestamp: new Date().toISOString(),
                source: 'local-server-load-test'
              })
              .timeout(10000);
            
            const responseTime = Date.now() - requestStart;
            
            return {
              index: requestIndex,
              success: true,
              responseTime: responseTime,
              status: response.status
            };
            
          } catch (error) {
            const responseTime = Date.now() - requestStart;
            
            return {
              index: requestIndex,
              success: false,
              responseTime: responseTime,
              error: error.message
            };
          }
        });
        
        const batchResults = await Promise.all(batchPromises);
        allResults.push(...batchResults);
        
        // Brief pause between batches
        if (batch < Math.ceil(concurrentRequests / batchSize) - 1) {
          await global.sleep(200);
        }
      }
      
      // Analyze results
      const successful = allResults.filter(r => r.success).length;
      const failed = allResults.filter(r => !r.success).length;
      const responseTimes = allResults.filter(r => r.success).map(r => r.responseTime);
      
      const avgResponseTime = responseTimes.length > 0 
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
        : 0;
      
      const minResponseTime = responseTimes.length > 0 ? Math.min(...responseTimes) : 0;
      const maxResponseTime = responseTimes.length > 0 ? Math.max(...responseTimes) : 0;
      
      const duration = Date.now() - start;
      const throughput = (successful / (duration / 1000)).toFixed(2);
      
      // Log results
      global.testLogger.info('📊 LOCAL SERVER LOAD TEST RESULTS:');
      global.testLogger.info(`   Total Requests: ${concurrentRequests}`);
      global.testLogger.info(`   Successful: ${successful} (${((successful / concurrentRequests) * 100).toFixed(1)}%)`);
      global.testLogger.info(`   Failed: ${failed} (${((failed / concurrentRequests) * 100).toFixed(1)}%)`);
      global.testLogger.info(`   Duration: ${(duration / 1000).toFixed(2)}s`);
      global.testLogger.info(`   Throughput: ${throughput} requests/sec`);
      global.testLogger.info(`   Response Times:`);
      global.testLogger.info(`     Average: ${avgResponseTime.toFixed(0)}ms`);
      global.testLogger.info(`     Min: ${minResponseTime}ms`);
      global.testLogger.info(`     Max: ${maxResponseTime}ms`);
      
      // Performance assertions
      expect(successful).toBeGreaterThan(concurrentRequests * 0.9); // At least 90% success rate
      expect(avgResponseTime).toBeLessThan(2000); // Average under 2 seconds
      
      global.testLogger.recordTestResult('Local Server Load Test', 'passed', duration);
    });
  });

  describe('Stress Testing', () => {
    test('should handle system stress test', async () => {
      const start = Date.now();
      
      global.testLogger.info('Starting system stress test...');
      
      const stressPhases = [
        { users: 10, duration: 5000, description: 'Warm-up phase' },
        { users: 25, duration: 10000, description: 'Normal load phase' },
        { users: 50, duration: 10000, description: 'High load phase' },
        { users: 75, duration: 5000, description: 'Stress phase' },
        { users: 25, duration: 5000, description: 'Cool-down phase' }
      ];
      
      const allPhaseResults = [];
      
      for (const phase of stressPhases) {
        global.testLogger.info(`📈 ${phase.description}: ${phase.users} users for ${phase.duration / 1000}s`);
        
        const phaseStart = Date.now();
        const phaseResults = await this.runStressPhase(phase);
        const phaseDuration = Date.now() - phaseStart;
        
        const successful = phaseResults.filter(r => r.success).length;
        const failed = phaseResults.filter(r => !r.success).length;
        const avgResponseTime = phaseResults.filter(r => r.success)
          .reduce((sum, r, _, arr) => sum + r.responseTime / arr.length, 0);
        
        global.testLogger.info(`   Results: ${successful} successful, ${failed} failed`);
        global.testLogger.info(`   Avg response time: ${avgResponseTime.toFixed(0)}ms`);
        global.testLogger.info(`   Phase duration: ${(phaseDuration / 1000).toFixed(1)}s`);
        
        allPhaseResults.push({
          phase: phase.description,
          users: phase.users,
          successful: successful,
          failed: failed,
          avgResponseTime: avgResponseTime,
          duration: phaseDuration
        });
        
        // Brief pause between phases
        await global.sleep(1000);
      }
      
      // Analyze overall stress test results
      const totalSuccessful = allPhaseResults.reduce((sum, p) => sum + p.successful, 0);
      const totalFailed = allPhaseResults.reduce((sum, p) => sum + p.failed, 0);
      const totalMessages = totalSuccessful + totalFailed;
      const overallSuccessRate = (totalSuccessful / totalMessages) * 100;
      
      global.testLogger.info('📊 STRESS TEST SUMMARY:');
      global.testLogger.info(`   Total Messages: ${totalMessages}`);
      global.testLogger.info(`   Overall Success Rate: ${overallSuccessRate.toFixed(1)}%`);
      global.testLogger.info(`   Total Duration: ${((Date.now() - start) / 1000).toFixed(1)}s`);
      
      // Performance assertions
      expect(overallSuccessRate).toBeGreaterThan(70); // At least 70% overall success under stress
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('System Stress Test', 'passed', duration);
    });

    async runStressPhase(phase) {
      const results = [];
      const endTime = Date.now() + phase.duration;
      let messageCounter = 0;
      
      // Create user workers
      const userPromises = Array(phase.users).fill().map(async (_, userIndex) => {
        const userResults = [];
        
        while (Date.now() < endTime) {
          const messageStart = Date.now();
          messageCounter++;
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
              .post('/chat')
              .send({
                message: `Stress test message ${messageCounter} from user ${userIndex}`,
                userId: `stress-user-${userIndex}`,
                timestamp: new Date().toISOString(),
                source: 'stress-test'
              })
              .timeout(10000);
            
            const responseTime = Date.now() - messageStart;
            
            userResults.push({
              user: userIndex,
              success: true,
              responseTime: responseTime,
              status: response.body.status
            });
            
          } catch (error) {
            const responseTime = Date.now() - messageStart;
            
            userResults.push({
              user: userIndex,
              success: false,
              responseTime: responseTime,
              error: error.message
            });
          }
          
          // Small delay to prevent overwhelming
          await global.sleep(Math.random() * 200 + 100);
        }
        
        return userResults;
      });
      
      const allUserResults = await Promise.all(userPromises);
      return allUserResults.flat();
    }
  });

  describe('Endurance Testing', () => {
    test('should handle extended endurance test', async () => {
      const start = Date.now();
      
      global.testLogger.info('Starting endurance test (reduced duration for testing)...');
      
      const testDuration = 60000; // 1 minute for testing (normally would be much longer)
      const concurrentUsers = 5;
      const messageInterval = 2000; // 2 seconds between messages
      
      global.testLogger.info(`Running for ${testDuration / 1000}s with ${concurrentUsers} users`);
      
      let totalMessages = 0;
      let successfulMessages = 0;
      let failedMessages = 0;
      const responseTimeHistory = [];
      
      const endTime = Date.now() + testDuration;
      
      // Create persistent user simulations
      const userPromises = Array(concurrentUsers).fill().map(async (_, userIndex) => {
        let messageCount = 0;
        
        while (Date.now() < endTime) {
          const messageStart = Date.now();
          messageCount++;
          totalMessages++;
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
              .post('/chat')
              .send({
                message: `Endurance test message ${messageCount} from user ${userIndex}`,
                userId: `endurance-user-${userIndex}`,
                timestamp: new Date().toISOString(),
                source: 'endurance-test'
              })
              .timeout(15000);
            
            const responseTime = Date.now() - messageStart;
            successfulMessages++;
            responseTimeHistory.push({
              timestamp: Date.now(),
              responseTime: responseTime,
              user: userIndex
            });
            
            global.testLogger.debug(`User ${userIndex} message ${messageCount}: ${responseTime}ms`);
            
          } catch (error) {
            failedMessages++;
            global.testLogger.warn(`User ${userIndex} message ${messageCount} failed: ${error.message}`);
          }
          
          // Wait for next message interval
          await global.sleep(messageInterval);
        }
        
        global.testLogger.info(`User ${userIndex} sent ${messageCount} messages`);
        return messageCount;
      });
      
      await Promise.all(userPromises);
      
      // Analyze endurance results
      const actualDuration = Date.now() - start;
      const avgResponseTime = responseTimeHistory.length > 0 
        ? responseTimeHistory.reduce((sum, r) => sum + r.responseTime, 0) / responseTimeHistory.length
        : 0;
      
      const successRate = (successfulMessages / totalMessages) * 100;
      const throughput = (successfulMessages / (actualDuration / 1000)).toFixed(2);
      
      // Analyze response time trend (check for degradation)
      const firstHalf = responseTimeHistory.slice(0, Math.floor(responseTimeHistory.length / 2));
      const secondHalf = responseTimeHistory.slice(Math.floor(responseTimeHistory.length / 2));
      
      const firstHalfAvg = firstHalf.length > 0 
        ? firstHalf.reduce((sum, r) => sum + r.responseTime, 0) / firstHalf.length 
        : 0;
      
      const secondHalfAvg = secondHalf.length > 0 
        ? secondHalf.reduce((sum, r) => sum + r.responseTime, 0) / secondHalf.length 
        : 0;
      
      const performanceDegradation = secondHalfAvg > firstHalfAvg 
        ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg * 100).toFixed(1)
        : 0;
      
      global.testLogger.info('📊 ENDURANCE TEST RESULTS:');
      global.testLogger.info(`   Duration: ${(actualDuration / 1000).toFixed(1)}s`);
      global.testLogger.info(`   Total Messages: ${totalMessages}`);
      global.testLogger.info(`   Successful: ${successfulMessages} (${successRate.toFixed(1)}%)`);
      global.testLogger.info(`   Failed: ${failedMessages} (${((failedMessages / totalMessages) * 100).toFixed(1)}%)`);
      global.testLogger.info(`   Average Response Time: ${avgResponseTime.toFixed(0)}ms`);
      global.testLogger.info(`   Throughput: ${throughput} messages/sec`);
      global.testLogger.info(`   Performance Trend:`);
      global.testLogger.info(`     First half average: ${firstHalfAvg.toFixed(0)}ms`);
      global.testLogger.info(`     Second half average: ${secondHalfAvg.toFixed(0)}ms`);
      global.testLogger.info(`     Degradation: ${performanceDegradation}%`);
      
      // Performance assertions
      expect(successRate).toBeGreaterThan(80); // At least 80% success rate over time
      expect(avgResponseTime).toBeLessThan(8000); // Average under 8 seconds
      expect(parseFloat(performanceDegradation)).toBeLessThan(50); // Less than 50% degradation
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Endurance Test', 'passed', duration);
    });
  });

  describe('Memory and Resource Testing', () => {
    test('should handle memory pressure test', async () => {
      const start = Date.now();
      
      global.testLogger.info('Starting memory pressure test...');
      
      // Get initial memory usage
      const initialMemory = await this.getSystemMemoryUsage();
      global.testLogger.info(`Initial system memory usage:`, initialMemory);
      
      const largeMessageSize = 50000; // 50KB messages
      const messageCount = 20;
      
      global.testLogger.info(`Sending ${messageCount} large messages (${largeMessageSize} bytes each)`);
      
      const results = [];
      
      for (let i = 0; i < messageCount; i++) {
        const messageStart = Date.now();
        const largeMessage = 'A'.repeat(largeMessageSize);
        
        try {
          const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
            .post('/chat')
            .send({
              message: largeMessage,
              userId: `memory-test-user-${i}`,
              timestamp: new Date().toISOString(),
              source: 'memory-pressure-test',
              largeData: 'B'.repeat(largeMessageSize / 2) // Additional large data
            })
            .timeout(20000);
          
          const responseTime = Date.now() - messageStart;
          
          results.push({
            index: i,
            success: true,
            responseTime: responseTime,
            messageSize: largeMessageSize
          });
          
          global.testLogger.debug(`Large message ${i + 1}/${messageCount}: ${responseTime}ms`);
          
        } catch (error) {
          const responseTime = Date.now() - messageStart;
          
          results.push({
            index: i,
            success: false,
            responseTime: responseTime,
            error: error.message,
            messageSize: largeMessageSize
          });
          
          global.testLogger.warn(`Large message ${i + 1} failed: ${error.message}`);
        }
        
        // Check memory usage every few messages
        if ((i + 1) % 5 === 0) {
          const currentMemory = await this.getSystemMemoryUsage();
          global.testLogger.debug(`Memory usage after ${i + 1} messages:`, currentMemory);
        }
        
        await global.sleep(500); // Brief pause between large messages
      }
      
      // Get final memory usage
      const finalMemory = await this.getSystemMemoryUsage();
      global.testLogger.info(`Final system memory usage:`, finalMemory);
      
      // Analyze results
      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => r.success === false).length;
      const avgResponseTime = results.filter(r => r.success)
        .reduce((sum, r, _, arr) => sum + r.responseTime / arr.length, 0);
      
      const totalDataSent = successful * largeMessageSize * 1.5; // Message + additional data
      
      global.testLogger.info('📊 MEMORY PRESSURE TEST RESULTS:');
      global.testLogger.info(`   Large Messages Sent: ${messageCount}`);
      global.testLogger.info(`   Successful: ${successful} (${((successful / messageCount) * 100).toFixed(1)}%)`);
      global.testLogger.info(`   Failed: ${failed}`);
      global.testLogger.info(`   Average Response Time: ${avgResponseTime.toFixed(0)}ms`);
      global.testLogger.info(`   Total Data Sent: ${(totalDataSent / 1024 / 1024).toFixed(2)} MB`);
      
      // Performance assertions
      expect(successful).toBeGreaterThan(messageCount * 0.8); // At least 80% success with large messages
      expect(avgResponseTime).toBeLessThan(15000); // Under 15 seconds for large messages
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Memory Pressure Test', 'passed', duration);
    });

    async getSystemMemoryUsage() {
      try {
        const healthResponses = await Promise.all([
          request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE).get('/health'),
          request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER).get('/health')
        ]);
        
        return {
          cloudBridge: healthResponses[0].body.memory || 'unknown',
          localServer: healthResponses[1].body.memory || 'unknown'
        };
      } catch (error) {
        global.testLogger.warn('Failed to get memory usage:', error.message);
        return { error: error.message };
      }
    }
  });

  describe('Scalability Testing', () => {
    test('should measure scalability characteristics', async () => {
      const start = Date.now();
      
      global.testLogger.info('Starting scalability test...');
      
      const scalabilityLevels = [
        { users: 5, description: 'Baseline' },
        { users: 10, description: 'Double load' },
        { users: 20, description: 'Quadruple load' },
        { users: 30, description: 'Peak load' }
      ];
      
      const scalabilityResults = [];
      
      for (const level of scalabilityLevels) {
        global.testLogger.info(`📈 Testing scalability: ${level.description} (${level.users} users)`);
        
        const levelStart = Date.now();
        const levelResults = await this.runScalabilityLevel(level.users);
        const levelDuration = Date.now() - levelStart;
        
        const successful = levelResults.filter(r => r.success).length;
        const failed = levelResults.filter(r => !r.success).length;
        const avgResponseTime = levelResults.filter(r => r.success)
          .reduce((sum, r, _, arr) => sum + r.responseTime / arr.length, 0);
        
        const throughput = (successful / (levelDuration / 1000)).toFixed(2);
        
        scalabilityResults.push({
          users: level.users,
          successful: successful,
          failed: failed,
          avgResponseTime: avgResponseTime,
          throughput: parseFloat(throughput),
          duration: levelDuration
        });
        
        global.testLogger.info(`   Results: ${successful} successful, ${failed} failed`);
        global.testLogger.info(`   Avg response time: ${avgResponseTime.toFixed(0)}ms`);
        global.testLogger.info(`   Throughput: ${throughput} messages/sec`);
        
        // Brief pause between levels
        await global.sleep(2000);
      }
      
      // Analyze scalability trends
      global.testLogger.info('📊 SCALABILITY ANALYSIS:');
      
      scalabilityResults.forEach(result => {
        global.testLogger.info(`   ${result.users} users: ${result.throughput} msg/sec, ${result.avgResponseTime.toFixed(0)}ms avg`);
      });
      
      // Calculate scalability efficiency
      const baseline = scalabilityResults[0];
      const peak = scalabilityResults[scalabilityResults.length - 1];
      
      const userScaling = peak.users / baseline.users;
      const throughputScaling = peak.throughput / baseline.throughput;
      const scalabilityEfficiency = (throughputScaling / userScaling) * 100;
      
      global.testLogger.info(`   User scaling: ${userScaling}x`);
      global.testLogger.info(`   Throughput scaling: ${throughputScaling.toFixed(2)}x`);
      global.testLogger.info(`   Scalability efficiency: ${scalabilityEfficiency.toFixed(1)}%`);
      
      // Performance assertions
      expect(scalabilityEfficiency).toBeGreaterThan(30); // At least 30% scalability efficiency
      expect(peak.successful).toBeGreaterThan(0); // System should handle peak load
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Scalability Test', 'passed', duration);
    });

    async runScalabilityLevel(userCount) {
      const messagesPerUser = 3;
      const results = [];
      
      const userPromises = Array(userCount).fill().map(async (_, userIndex) => {
        const userResults = [];
        
        for (let msgIndex = 0; msgIndex < messagesPerUser; msgIndex++) {
          const messageStart = Date.now();
          
          try {
            const response = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
              .post('/chat')
              .send({
                message: `Scalability test message ${msgIndex + 1} from user ${userIndex + 1}`,
                userId: `scale-user-${userIndex}`,
                timestamp: new Date().toISOString(),
                source: 'scalability-test'
              })
              .timeout(12000);
            
            const responseTime = Date.now() - messageStart;
            
            userResults.push({
              user: userIndex,
              success: true,
              responseTime: responseTime
            });
            
          } catch (error) {
            const responseTime = Date.now() - messageStart;
            
            userResults.push({
              user: userIndex,
              success: false,
              responseTime: responseTime,
              error: error.message
            });
          }
          
          await global.sleep(100);
        }
        
        return userResults;
      });
      
      const allResults = await Promise.all(userPromises);
      return allResults.flat();
    }
  });
});