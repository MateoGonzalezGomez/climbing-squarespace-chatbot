const http = require('http');

const SERVER_HOST = 'localhost';
const SERVER_PORT = 3001;
const BASE_URL = `http://${SERVER_HOST}:${SERVER_PORT}`;

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  reset: '\x1b[0m',
  bold: '\x1b[1m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let responseData = '';
      
      res.on('data', (chunk) => {
        responseData += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsedData = responseData ? JSON.parse(responseData) : {};
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: parsedData
          });
        } catch (error) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            data: responseData
          });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

async function testHealthEndpoint() {
  log('blue', '\n🏥 Testing Health Endpoint');
  log('blue', '=' .repeat(40));
  
  try {
    const options = {
      hostname: SERVER_HOST,
      port: SERVER_PORT,
      path: '/health',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    const response = await makeRequest(options);
    
    if (response.statusCode === 200) {
      log('green', '✅ Health endpoint: PASSED');
      console.log('   Status:', response.data.status);
      console.log('   Port:', response.data.port);
      console.log('   Uptime:', response.data.uptime + 's');
    } else {
      log('red', '❌ Health endpoint: FAILED');
      console.log('   Status Code:', response.statusCode);
    }
  } catch (error) {
    log('red', '❌ Health endpoint: ERROR');
    console.log('   Error:', error.message);
  }
}

async function testRootEndpoint() {
  log('blue', '\n🏠 Testing Root Endpoint');
  log('blue', '=' .repeat(40));
  
  try {
    const options = {
      hostname: SERVER_HOST,
      port: SERVER_PORT,
      path: '/',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    const response = await makeRequest(options);
    
    if (response.statusCode === 200) {
      log('green', '✅ Root endpoint: PASSED');
      console.log('   Message:', response.data.message);
      console.log('   Available endpoints:', Object.keys(response.data.endpoints).join(', '));
    } else {
      log('red', '❌ Root endpoint: FAILED');
      console.log('   Status Code:', response.statusCode);
    }
  } catch (error) {
    log('red', '❌ Root endpoint: ERROR');
    console.log('   Error:', error.message);
  }
}

async function testMessageEndpoint() {
  log('blue', '\n💬 Testing Message Endpoint');
  log('blue', '=' .repeat(40));
  
  const testCases = [
    {
      name: 'Valid message with all fields',
      data: {
        message: 'What is the best climbing route for beginners?',
        userId: 'test-user-123',
        timestamp: new Date().toISOString()
      },
      expectedStatus: 200
    },
    {
      name: 'Valid message with minimal fields',
      data: {
        message: 'Hello climbing bot!'
      },
      expectedStatus: 200
    },
    {
      name: 'Missing message field',
      data: {
        userId: 'test-user-456',
        timestamp: new Date().toISOString()
      },
      expectedStatus: 400
    },
    {
      name: 'Empty message',
      data: {
        message: '',
        userId: 'test-user-789'
      },
      expectedStatus: 400
    }
  ];
  
  for (const testCase of testCases) {
    try {
      console.log(`\n   Testing: ${testCase.name}`);
      
      const options = {
        hostname: SERVER_HOST,
        port: SERVER_PORT,
        path: '/api/message',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      };
      
      const response = await makeRequest(options, testCase.data);
      
      if (response.statusCode === testCase.expectedStatus) {
        log('green', `   ✅ ${testCase.name}: PASSED`);
        if (response.data.reply) {
          console.log(`   Reply: ${response.data.reply.substring(0, 60)}...`);
        }
        if (response.data.status) {
          console.log(`   Status: ${response.data.status}`);
        }
      } else {
        log('red', `   ❌ ${testCase.name}: FAILED`);
        console.log(`   Expected: ${testCase.expectedStatus}, Got: ${response.statusCode}`);
      }
    } catch (error) {
      log('red', `   ❌ ${testCase.name}: ERROR`);
      console.log('   Error:', error.message);
    }
  }
}

async function test404Endpoint() {
  log('blue', '\n🚫 Testing 404 Endpoint');
  log('blue', '=' .repeat(40));
  
  try {
    const options = {
      hostname: SERVER_HOST,
      port: SERVER_PORT,
      path: '/nonexistent-endpoint',
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    };
    
    const response = await makeRequest(options);
    
    if (response.statusCode === 404) {
      log('green', '✅ 404 handling: PASSED');
      console.log('   Message:', response.data.message);
    } else {
      log('red', '❌ 404 handling: FAILED');
      console.log('   Expected: 404, Got:', response.statusCode);
    }
  } catch (error) {
    log('red', '❌ 404 handling: ERROR');
    console.log('   Error:', error.message);
  }
}

async function checkServerAvailability() {
  log('yellow', '🔍 Checking server availability...');
  
  try {
    const options = {
      hostname: SERVER_HOST,
      port: SERVER_PORT,
      path: '/health',
      method: 'GET',
      timeout: 5000
    };
    
    await makeRequest(options);
    return true;
  } catch (error) {
    log('red', `❌ Server not available at ${BASE_URL}`);
    console.log('   Make sure the server is running with: npm start');
    return false;
  }
}

async function runTests() {
  log('bold', '🧗‍♂️ Climbing Chatbot Server Tests');
  log('bold', '=' .repeat(50));
  
  console.log(`Testing server at: ${BASE_URL}`);
  
  // Check if server is running
  const serverAvailable = await checkServerAvailability();
  if (!serverAvailable) {
    process.exit(1);
  }
  
  log('green', '✅ Server is running and accessible');
  
  // Run all tests
  await testRootEndpoint();
  await testHealthEndpoint();
  await testMessageEndpoint();
  await test404Endpoint();
  
  log('bold', '\n🎉 Test Suite Complete!');
  log('bold', '=' .repeat(50));
  
  console.log('\nNext steps:');
  console.log('1. Start the server: npm start');
  console.log('2. Test with curl commands (see README)');
  console.log('3. Integrate with Squarespace widget');
  console.log('4. Add climbing knowledge AI processing');
}

// Run tests if this script is executed directly
if (require.main === module) {
  runTests().catch((error) => {
    log('red', '❌ Test suite failed:');
    console.error(error);
    process.exit(1);
  });
}

module.exports = { runTests };