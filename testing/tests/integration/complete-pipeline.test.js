/**
 * Integration Tests - Complete Message Pipeline
 * Tests the entire flow: Squarespace Widget → Cloud Bridge → Local Server
 */

const request = require('supertest');
const { chromium } = require('playwright');

describe('Integration Tests - Complete Pipeline', () => {
  let browser;
  let page;
  let context;

  beforeAll(async () => {
    global.testLogger.setSuite('Complete Pipeline Integration Tests');
    
    // Launch browser for widget testing
    browser = await chromium.launch({ 
      headless: process.env.HEADLESS !== 'false',
      slowMo: process.env.SLOW_MO ? parseInt(process.env.SLOW_MO) : 0
    });
    
    // Verify all services are running
    await verifyServicesHealth();
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
  });

  beforeEach(async () => {
    context = await browser.newContext();
    page = await context.newPage();
    
    // Set up request/response logging
    page.on('request', request => {
      global.testLogger.debug(`🌐 Request: ${request.method()} ${request.url()}`);
    });
    
    page.on('response', response => {
      global.testLogger.debug(`📥 Response: ${response.status()} ${response.url()}`);
    });

    // Load widget with proper configuration
    await setupWidgetForTesting();
  });

  afterEach(async () => {
    if (context) {
      await context.close();
    }
  });

  async function verifyServicesHealth() {
    global.testLogger.info('Verifying all services are healthy...');
    
    // Check Cloud Bridge
    try {
      const cloudBridgeHealth = await request(global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE)
        .get('/health')
        .expect(200);
      
      global.testLogger.success('✅ Cloud Bridge is healthy');
      global.testLogger.debug('Cloud Bridge Health:', cloudBridgeHealth.body);
    } catch (error) {
      global.testLogger.error('❌ Cloud Bridge health check failed', { error: error.message });
      throw new Error(`Cloud Bridge is not healthy: ${error.message}`);
    }

    // Check Local Server
    try {
      const localServerHealth = await request(global.TEST_CONFIG.ENDPOINTS.LOCAL_SERVER)
        .get('/health')
        .expect(200);
      
      global.testLogger.success('✅ Local Server is healthy');
      global.testLogger.debug('Local Server Health:', localServerHealth.body);
    } catch (error) {
      global.testLogger.error('❌ Local Server health check failed', { error: error.message });
      throw new Error(`Local Server is not healthy: ${error.message}`);
    }
  }

  async function setupWidgetForTesting() {
    const widgetHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Integration Test - Chat Widget</title>
    <style>
        /* Basic styling for testing */
        .chat-widget { position: fixed; bottom: 20px; right: 20px; }
        .chat-container { width: 300px; height: 400px; border: 1px solid #ccc; background: white; display: none; }
        .chat-container[aria-hidden="false"] { display: block; }
        .chat-messages { height: 250px; overflow-y: auto; padding: 10px; }
        .chat-form { padding: 10px; border-top: 1px solid #ccc; }
        #chat-input { width: 100%; padding: 8px; border: 1px solid #ccc; }
        #send-button { margin-top: 5px; padding: 8px 16px; }
        .message { margin: 10px 0; }
        .user-message { text-align: right; color: blue; }
        .assistant-message { text-align: left; color: green; }
        .connection-status { padding: 5px; font-size: 12px; }
        .connection-status.connected { color: green; }
        .connection-status.offline { color: red; }
        .connection-status.connecting { color: orange; }
        .typing-indicator { font-style: italic; color: #666; }
        .modal { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: white; border: 1px solid #ccc; padding: 20px; }
        .modal[aria-hidden="false"] { display: block; }
    </style>
</head>
<body>
    <div id="climbing-chat-widget" class="chat-widget">
        <button id="chat-toggle" class="chat-toggle" aria-label="Open climbing chat assistant">
            💬 Chat
        </button>
        
        <div id="chat-container" class="chat-container" aria-hidden="true">
            <div class="chat-header">
                <h3>Climbing Assistant</h3>
                <button id="chat-minimize" class="minimize-btn">−</button>
            </div>
            
            <div id="connection-status" class="connection-status connected">
                <div class="status-indicator"></div>
                <span class="status-text">Connected</span>
            </div>
            
            <div id="chat-messages" class="chat-messages" role="log">
                <div id="typing-indicator" class="typing-indicator" aria-hidden="true">
                    <span>Assistant is typing...</span>
                </div>
            </div>
            
            <form id="chat-form" class="chat-form">
                <textarea id="chat-input" placeholder="Ask about climbing..." maxlength="1000"></textarea>
                <button id="send-button" type="submit" disabled>Send</button>
            </form>
        </div>
    </div>
    
    <div id="error-modal" class="modal" aria-hidden="true">
        <div class="modal-content">
            <h3>Connection Error</h3>
            <p id="error-message">Unable to connect to the climbing assistant.</p>
            <button class="btn modal-close">Try Again</button>
        </div>
    </div>
    
    <div id="chat-announcements" aria-live="polite" aria-atomic="true" style="position: absolute; left: -10000px;"></div>
    
    <script>
        window.CLIMBING_CHAT_CONFIG = {
            apiEndpoint: '${global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE}/chat',
            theme: 'climbing',
            autoOpen: false,
            welcomeMessage: false,
            maxMessageLength: 1000,
            typingDelay: 100, // Faster for testing
            retryAttempts: 3,
            timeout: 15000
        };
    </script>
</body>
</html>`;

    await page.setContent(widgetHtml, { waitUntil: 'domcontentloaded' });
    
    // Load the widget JavaScript (simulate inline for testing)
    await page.addScriptTag({ 
      content: `
        // Simplified widget implementation for testing
        (function() {
            let isOpen = false;
            let isConnected = true;
            const config = window.CLIMBING_CHAT_CONFIG;
            
            function addMessage(content, type = 'assistant') {
                const messages = document.getElementById('chat-messages');
                const messageDiv = document.createElement('div');
                messageDiv.className = 'message ' + type + '-message';
                messageDiv.innerHTML = '<div class="message-content">' + content + '</div>';
                messages.appendChild(messageDiv);
                messages.scrollTop = messages.scrollHeight;
            }
            
            function updateConnectionStatus(status) {
                const statusEl = document.getElementById('connection-status');
                statusEl.className = 'connection-status ' + status;
                statusEl.querySelector('.status-text').textContent = 
                    status === 'connected' ? 'Connected' : 
                    status === 'connecting' ? 'Connecting...' : 'Offline';
            }
            
            async function sendMessage(message) {
                try {
                    updateConnectionStatus('connecting');
                    
                    const response = await fetch(config.apiEndpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            message: message,
                            userId: 'integration-test-user',
                            timestamp: new Date().toISOString(),
                            source: 'integration-test'
                        })
                    });
                    
                    if (!response.ok) {
                        throw new Error('HTTP ' + response.status);
                    }
                    
                    const data = await response.json();
                    updateConnectionStatus('connected');
                    
                    // Add assistant response
                    if (data.reply) {
                        addMessage(data.reply, 'assistant');
                    }
                    
                    return data;
                } catch (error) {
                    updateConnectionStatus('offline');
                    addMessage('Connection error: ' + error.message, 'assistant');
                    throw error;
                }
            }
            
            // Event handlers
            document.getElementById('chat-toggle').onclick = function() {
                isOpen = !isOpen;
                const container = document.getElementById('chat-container');
                container.setAttribute('aria-hidden', !isOpen);
                this.setAttribute('aria-expanded', isOpen);
            };
            
            document.getElementById('chat-minimize').onclick = function() {
                isOpen = false;
                document.getElementById('chat-container').setAttribute('aria-hidden', 'true');
                document.getElementById('chat-toggle').setAttribute('aria-expanded', 'false');
            };
            
            document.getElementById('chat-form').onsubmit = async function(e) {
                e.preventDefault();
                const input = document.getElementById('chat-input');
                const message = input.value.trim();
                if (!message) return;
                
                // Add user message
                addMessage(message, 'user');
                input.value = '';
                document.getElementById('send-button').disabled = true;
                
                // Send to API
                try {
                    await sendMessage(message);
                } catch (error) {
                    console.error('Send failed:', error);
                }
            };
            
            document.getElementById('chat-input').oninput = function() {
                document.getElementById('send-button').disabled = !this.value.trim();
            };
            
            // Expose for testing
            window.testWidget = { addMessage, sendMessage, updateConnectionStatus };
        })();
      `
    });
  }

  describe('End-to-End Message Flow', () => {
    test('should complete full message pipeline successfully', async () => {
      const start = Date.now();
      
      global.testLogger.info('🚀 Testing complete message pipeline...');
      
      // Step 1: Open chat widget
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const isOpen = await page.getAttribute('#chat-container', 'aria-hidden');
      expect(isOpen).toBe('false');
      global.testLogger.info('✅ Step 1: Chat widget opened');
      
      // Step 2: Send message through widget
      const testMessage = 'Integration test message from Squarespace widget';
      await page.fill('#chat-input', testMessage);
      await page.waitForTimeout(100);
      
      // Verify send button is enabled
      const sendButtonEnabled = await page.$eval('#send-button', el => !el.disabled);
      expect(sendButtonEnabled).toBe(true);
      global.testLogger.info('✅ Step 2: Message entered and send button enabled');
      
      // Step 3: Submit message and wait for response
      await page.click('#send-button');
      global.testLogger.info('✅ Step 3: Message submitted via widget');
      
      // Wait for processing (give enough time for the full pipeline)
      await page.waitForTimeout(3000);
      
      // Step 4: Verify user message appears in chat
      const userMessages = await page.$$('.user-message');
      expect(userMessages.length).toBeGreaterThan(0);
      
      const userMessageText = await page.$eval('.user-message .message-content', 
        el => el.textContent
      );
      expect(userMessageText).toBe(testMessage);
      global.testLogger.info('✅ Step 4: User message displayed in chat');
      
      // Step 5: Verify assistant response appears
      await page.waitForSelector('.assistant-message', { timeout: 5000 });
      
      const assistantMessages = await page.$$('.assistant-message');
      expect(assistantMessages.length).toBeGreaterThan(0);
      
      const assistantMessageText = await page.$eval('.assistant-message .message-content', 
        el => el.textContent
      );
      expect(assistantMessageText).toBeTruthy();
      expect(assistantMessageText.length).toBeGreaterThan(0);
      global.testLogger.info('✅ Step 5: Assistant response received and displayed');
      
      // Step 6: Verify connection status shows connected
      const connectionStatus = await page.$eval('.status-text', el => el.textContent);
      expect(connectionStatus).toBe('Connected');
      global.testLogger.info('✅ Step 6: Connection status shows connected');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Complete Pipeline Flow', 'passed', duration);
      
      // Log success details
      global.testLogger.success(`🎉 PIPELINE TEST COMPLETED SUCCESSFULLY`);
      global.testLogger.info(`📊 Total processing time: ${duration}ms`);
      global.testLogger.info(`📝 User message: "${testMessage}"`);
      global.testLogger.info(`🤖 Assistant response: "${assistantMessageText.substring(0, 100)}${assistantMessageText.length > 100 ? '...' : ''}"`);
    });

    test('should handle multiple sequential messages', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing multiple sequential messages...');
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const messages = [
        'First test message',
        'Second test message', 
        'Third test message'
      ];
      
      for (let i = 0; i < messages.length; i++) {
        const message = messages[i];
        
        // Send message
        await page.fill('#chat-input', message);
        await page.click('#send-button');
        
        global.testLogger.info(`📤 Sent message ${i + 1}: "${message}"`);
        
        // Wait for response before sending next
        await page.waitForSelector(`.assistant-message:nth-of-type(${i + 1})`, { 
          timeout: 10000 
        });
        
        global.testLogger.info(`📥 Received response ${i + 1}`);
        
        // Brief pause between messages
        await page.waitForTimeout(1000);
      }
      
      // Verify all messages were processed
      const userMessages = await page.$$('.user-message');
      const assistantMessages = await page.$$('.assistant-message');
      
      expect(userMessages.length).toBe(3);
      expect(assistantMessages.length).toBe(3);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Sequential Messages Processing', 'passed', duration);
    });

    test('should handle concurrent message attempts gracefully', async () => {
      const start = Date.now();
      
      global.testLogger.info('Testing concurrent message handling...');
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      // Try to send multiple messages rapidly (should be queued or rejected)
      const rapidMessages = [
        'Rapid message 1',
        'Rapid message 2',
        'Rapid message 3'
      ];
      
      // Send first message
      await page.fill('#chat-input', rapidMessages[0]);
      await page.click('#send-button');
      
      // Try to send more messages rapidly (input should be disabled)
      for (let i = 1; i < rapidMessages.length; i++) {
        await page.fill('#chat-input', rapidMessages[i]);
        
        const isDisabled = await page.$eval('#send-button', el => el.disabled);
        if (isDisabled) {
          global.testLogger.info(`✅ Send button properly disabled during processing`);
        }
        
        await page.waitForTimeout(100);
      }
      
      // Wait for processing to complete
      await page.waitForTimeout(5000);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Concurrent Message Handling', 'passed', duration);
    });
  });

  describe('Message Content Validation', () => {
    test('should handle special characters and emojis', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const specialMessage = '🧗‍♂️ Climbing is awesome! Testing special chars: áéíóú, ñ, ç, €, @#$%^&*()';
      
      await page.fill('#chat-input', specialMessage);
      await page.click('#send-button');
      
      // Wait for response
      await page.waitForTimeout(3000);
      
      // Verify message content is preserved
      const userMessageText = await page.$eval('.user-message .message-content', 
        el => el.textContent
      );
      expect(userMessageText).toBe(specialMessage);
      
      // Verify response is received
      await page.waitForSelector('.assistant-message');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Special Characters Handling', 'passed', duration);
    });

    test('should handle long messages', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const longMessage = 'A'.repeat(800); // Long but within limit
      
      await page.fill('#chat-input', longMessage);
      await page.click('#send-button');
      
      // Wait for response
      await page.waitForTimeout(5000);
      
      // Verify message was processed
      const userMessageText = await page.$eval('.user-message .message-content', 
        el => el.textContent
      );
      expect(userMessageText).toBe(longMessage);
      
      await page.waitForSelector('.assistant-message');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Long Message Handling', 'passed', duration);
    });

    test('should handle multiline messages', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const multilineMessage = 'Line 1\\nLine 2\\nLine 3';
      
      await page.fill('#chat-input', multilineMessage);
      await page.click('#send-button');
      
      // Wait for response
      await page.waitForTimeout(3000);
      
      await page.waitForSelector('.assistant-message');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Multiline Message Handling', 'passed', duration);
    });
  });

  describe('Performance Validation', () => {
    test('should respond within acceptable time limits', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const testMessage = 'Performance test message';
      
      // Measure response time
      const messageStart = Date.now();
      
      await page.fill('#chat-input', testMessage);
      await page.click('#send-button');
      
      // Wait for assistant response
      await page.waitForSelector('.assistant-message', { timeout: 10000 });
      
      const responseTime = Date.now() - messageStart;
      
      global.testLogger.info(`⏱️  Response time: ${responseTime}ms`);
      
      // Should respond within 10 seconds for integration test
      expect(responseTime).toBeLessThan(10000);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Response Time Performance', 'passed', duration);
    });

    test('should maintain performance under load', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      const loadTestMessages = Array(5).fill().map((_, i) => `Load test message ${i + 1}`);
      const responseTimes = [];
      
      for (const message of loadTestMessages) {
        const messageStart = Date.now();
        
        await page.fill('#chat-input', message);
        await page.click('#send-button');
        
        // Wait for response
        await page.waitForSelector(`.assistant-message:nth-of-type(${responseTimes.length + 1})`, {
          timeout: 15000
        });
        
        const responseTime = Date.now() - messageStart;
        responseTimes.push(responseTime);
        
        global.testLogger.info(`📊 Message ${responseTimes.length} response time: ${responseTime}ms`);
        
        await page.waitForTimeout(500); // Brief pause between messages
      }
      
      const avgResponseTime = responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length;
      const maxResponseTime = Math.max(...responseTimes);
      
      global.testLogger.info(`📈 Average response time: ${avgResponseTime.toFixed(2)}ms`);
      global.testLogger.info(`📈 Max response time: ${maxResponseTime}ms`);
      
      expect(avgResponseTime).toBeLessThan(8000); // 8 seconds average
      expect(maxResponseTime).toBeLessThan(15000); // 15 seconds max
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Load Performance Test', 'passed', duration);
    });
  });

  describe('Session Management', () => {
    test('should maintain session across multiple interactions', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      // Send multiple messages to test session continuity
      const sessionMessages = [
        'Hello, I need help with climbing',
        'What equipment do I need?',
        'Thank you for the help'
      ];
      
      for (let i = 0; i < sessionMessages.length; i++) {
        await page.fill('#chat-input', sessionMessages[i]);
        await page.click('#send-button');
        
        await page.waitForSelector(`.assistant-message:nth-of-type(${i + 1})`, {
          timeout: 10000
        });
        
        await page.waitForTimeout(1000);
      }
      
      // Verify all messages are in the conversation
      const userMessages = await page.$$('.user-message');
      const assistantMessages = await page.$$('.assistant-message');
      
      expect(userMessages.length).toBe(3);
      expect(assistantMessages.length).toBe(3);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Session Continuity', 'passed', duration);
    });

    test('should handle widget close and reopen', async () => {
      const start = Date.now();
      
      // Open and send message
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      await page.fill('#chat-input', 'Message before close');
      await page.click('#send-button');
      await page.waitForSelector('.assistant-message');
      
      // Close widget
      await page.click('#chat-minimize');
      await page.waitForTimeout(500);
      
      // Reopen widget
      await page.click('#chat-toggle');
      await page.waitForTimeout(200);
      
      // Verify previous messages are still there
      const messages = await page.$$('.message');
      expect(messages.length).toBeGreaterThan(0);
      
      // Send another message
      await page.fill('#chat-input', 'Message after reopen');
      await page.click('#send-button');
      await page.waitForSelector('.assistant-message:nth-of-type(2)');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Widget Close/Reopen Handling', 'passed', duration);
    });
  });
});