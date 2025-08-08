/**
 * Test script for Cloud Bridge endpoints
 * Tests all endpoints and tunnel connectivity
 */

const axios = require('axios');

// Configuration
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const TIMEOUT = 10000;

// Test data
const testMessage = {
  message: "Hello from test script! This is a test message from Squarespace.",
  userId: "test-user-123",
  timestamp: new Date().toISOString(),
  source: "test-script"
};

// Utility functions
function logSuccess(test, response) {
  console.log(`✅ ${test}: PASSED`);
  if (response.data) {
    console.log(`   Response: ${JSON.stringify(response.data, null, 2)}`);
  }
  console.log('');
}

function logError(test, error) {
  console.log(`❌ ${test}: FAILED`);
  console.log(`   Error: ${error.message}`);
  if (error.response?.data) {
    console.log(`   Response: ${JSON.stringify(error.response.data, null, 2)}`);
  }
  console.log('');
}

async function testEndpoint(name, config) {
  try {
    const response = await axios({
      timeout: TIMEOUT,
      ...config
    });
    logSuccess(name, response);
    return { success: true, response };
  } catch (error) {
    logError(name, error);
    return { success: false, error };
  }
}

async function runTests() {
  console.log('🧪 Cloud Bridge Endpoint Testing');
  console.log('═'.repeat(50));
  console.log(`🌐 Base URL: ${BASE_URL}`);
  console.log(`⏰ Timeout: ${TIMEOUT}ms`);
  console.log('');

  const results = [];

  // Test 1: Root endpoint
  console.log('📋 Test 1: Root Endpoint');
  console.log('─'.repeat(30));
  const rootTest = await testEndpoint('GET /', {
    method: 'GET',
    url: `${BASE_URL}/`
  });
  results.push({ name: 'Root Endpoint', ...rootTest });

  // Test 2: Health check
  console.log('📋 Test 2: Health Check');
  console.log('─'.repeat(30));
  const healthTest = await testEndpoint('GET /health', {
    method: 'GET',
    url: `${BASE_URL}/health`
  });
  results.push({ name: 'Health Check', ...healthTest });

  // Test 3: Status endpoint
  console.log('📋 Test 3: Status Endpoint');
  console.log('─'.repeat(30));
  const statusTest = await testEndpoint('GET /status', {
    method: 'GET',
    url: `${BASE_URL}/status`
  });
  results.push({ name: 'Status Endpoint', ...statusTest });

  // Test 4: Chat endpoint (main functionality)
  console.log('📋 Test 4: Chat Endpoint (Main Functionality)');
  console.log('─'.repeat(30));
  const chatTest = await testEndpoint('POST /chat', {
    method: 'POST',
    url: `${BASE_URL}/chat`,
    data: testMessage,
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'CloudBridge-Test/1.0'
    }
  });
  results.push({ name: 'Chat Endpoint', ...chatTest });

  // Test 5: Chat endpoint with missing data
  console.log('📋 Test 5: Chat Endpoint Validation');
  console.log('─'.repeat(30));
  const chatValidationTest = await testEndpoint('POST /chat (invalid)', {
    method: 'POST',
    url: `${BASE_URL}/chat`,
    data: { userId: 'test', timestamp: new Date().toISOString() }, // Missing message
    headers: {
      'Content-Type': 'application/json'
    },
    validateStatus: (status) => status === 400
  });
  results.push({ name: 'Chat Validation', ...chatValidationTest });

  // Test 6: 404 endpoint
  console.log('📋 Test 6: 404 Handling');
  console.log('─'.repeat(30));
  const notFoundTest = await testEndpoint('GET /nonexistent', {
    method: 'GET',
    url: `${BASE_URL}/nonexistent`,
    validateStatus: (status) => status === 404
  });
  results.push({ name: '404 Handling', ...notFoundTest });

  // Test 7: Options request (CORS preflight)
  console.log('📋 Test 7: CORS Preflight');
  console.log('─'.repeat(30));
  const corsTest = await testEndpoint('OPTIONS /chat', {
    method: 'OPTIONS',
    url: `${BASE_URL}/chat`,
    headers: {
      'Origin': 'https://test.squarespace.com',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'Content-Type'
    }
  });
  results.push({ name: 'CORS Preflight', ...corsTest });

  // Summary
  console.log('📊 TEST SUMMARY');
  console.log('═'.repeat(50));
  
  const passedTests = results.filter(r => r.success).length;
  const totalTests = results.length;
  
  console.log(`✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
  console.log('');

  results.forEach(result => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.name}`);
  });

  console.log('');

  if (passedTests === totalTests) {
    console.log('🎉 All tests passed! Cloud Bridge is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. Check the error details above.');
    
    if (results.find(r => r.name === 'Chat Endpoint' && !r.success)) {
      console.log('');
      console.log('🔧 Troubleshooting for Chat Endpoint failure:');
      console.log('1. Ensure local server is running');
      console.log('2. Verify tunnel is active and accessible');
      console.log('3. Check TUNNEL_URL environment variable');
      console.log('4. Review tunnel health in status endpoint');
    }
  }

  console.log('');
  console.log('🏁 Testing complete');
  
  // Exit with error code if tests failed
  process.exit(passedTests === totalTests ? 0 : 1);
}

// Performance test function
async function runPerformanceTest(requests = 10) {
  console.log('🚀 Performance Test');
  console.log('═'.repeat(30));
  console.log(`📊 Testing ${requests} concurrent requests`);
  console.log('');

  const startTime = Date.now();
  const promises = [];

  for (let i = 0; i < requests; i++) {
    const testData = {
      ...testMessage,
      message: `Performance test message ${i + 1}`,
      userId: `perf-test-${i + 1}`
    };

    promises.push(
      axios.post(`${BASE_URL}/chat`, testData, {
        timeout: TIMEOUT,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'CloudBridge-PerfTest/1.0'
        }
      }).catch(error => ({ error: error.message }))
    );
  }

  const results = await Promise.all(promises);
  const endTime = Date.now();
  
  const successful = results.filter(r => !r.error).length;
  const failed = results.filter(r => r.error).length;
  const totalTime = endTime - startTime;
  const avgTime = totalTime / requests;

  console.log(`✅ Successful: ${successful}/${requests}`);
  console.log(`❌ Failed: ${failed}/${requests}`);
  console.log(`⏱️  Total time: ${totalTime}ms`);
  console.log(`📈 Average time per request: ${avgTime.toFixed(2)}ms`);
  console.log(`🔄 Requests per second: ${(requests / (totalTime / 1000)).toFixed(2)}`);
  console.log('');

  if (failed > 0) {
    console.log('❌ Failed requests:');
    results.forEach((result, index) => {
      if (result.error) {
        console.log(`   Request ${index + 1}: ${result.error}`);
      }
    });
  }
}

// Run tests based on command line arguments
async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--perf') || args.includes('-p')) {
    const requests = parseInt(args.find(arg => arg.startsWith('--requests='))?.split('=')[1]) || 10;
    await runPerformanceTest(requests);
  } else if (args.includes('--help') || args.includes('-h')) {
    console.log('Cloud Bridge Test Script');
    console.log('');
    console.log('Usage:');
    console.log('  node test-endpoints.js              Run all endpoint tests');
    console.log('  node test-endpoints.js --perf       Run performance test (10 requests)');
    console.log('  node test-endpoints.js --perf --requests=20  Run performance test with custom count');
    console.log('');
    console.log('Environment Variables:');
    console.log('  TEST_BASE_URL     Base URL for testing (default: http://localhost:3000)');
    console.log('');
  } else {
    await runTests();
  }
}

// Handle errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection:', reason);
  process.exit(1);
});

// Run main function
if (require.main === module) {
  main();
}

module.exports = {
  runTests,
  runPerformanceTest,
  testEndpoint
};