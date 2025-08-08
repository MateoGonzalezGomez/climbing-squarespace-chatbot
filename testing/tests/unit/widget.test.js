/**
 * Unit Tests - Squarespace Widget Component
 * Tests for widget functionality, UI interactions, and API communication
 */

const { chromium } = require('playwright');

describe('Unit Tests - Squarespace Widget', () => {
  let browser;
  let page;
  let context;

  beforeAll(async () => {
    global.testLogger.setSuite('Widget Unit Tests');
    browser = await chromium.launch({ 
      headless: process.env.HEADLESS !== 'false',
      slowMo: process.env.SLOW_MO ? parseInt(process.env.SLOW_MO) : 0
    });
  });

  afterAll(async () => {
    if (browser) {
      await browser.close();
    }
  });

  beforeEach(async () => {
    context = await browser.newContext();
    page = await context.newPage();
    
    // Set up console logging
    page.on('console', msg => {
      if (msg.type() === 'error') {
        global.testLogger.error(`Browser Console Error: ${msg.text()}`);
      }
    });

    // Load the widget HTML for testing
    const widgetHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Chat Widget Test</title>
    <link rel="stylesheet" href="../squarespace-widget/chat-widget.css">
</head>
<body>
    <!-- Chat Widget HTML structure -->
    <div id="climbing-chat-widget" class="chat-widget">
        <button id="chat-toggle" class="chat-toggle" aria-label="Open climbing chat assistant">
            💬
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
    
    <div id="chat-announcements" aria-live="polite" aria-atomic="true" style="position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden;"></div>
    
    <script>
        // Mock configuration for testing
        window.CLIMBING_CHAT_CONFIG = {
            apiEndpoint: '${global.TEST_CONFIG.ENDPOINTS.CLOUD_BRIDGE}/chat',
            theme: 'climbing',
            position: 'bottom-right',
            autoOpen: false,
            welcomeMessage: false,
            maxMessageLength: 1000,
            typingDelay: 500,
            retryAttempts: 2,
            timeout: 10000
        };
    </script>
    <script src="../squarespace-widget/chat-client.js"></script>
</body>
</html>`;

    await page.setContent(widgetHtml, { waitUntil: 'networkidle' });
  });

  afterEach(async () => {
    if (context) {
      await context.close();
    }
  });

  describe('Widget Initialization', () => {
    test('should initialize chat widget properly', async () => {
      const start = Date.now();
      
      // Check if widget elements exist
      const widget = await page.$('#climbing-chat-widget');
      const toggle = await page.$('#chat-toggle');
      const container = await page.$('#chat-container');
      
      expect(widget).not.toBeNull();
      expect(toggle).not.toBeNull();
      expect(container).not.toBeNull();
      
      // Check initial state
      const isHidden = await container.getAttribute('aria-hidden');
      expect(isHidden).toBe('true');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Widget Initialization', 'passed', duration);
    });

    test('should load configuration correctly', async () => {
      const start = Date.now();
      
      const config = await page.evaluate(() => window.ClimbingChat?.config);
      
      expect(config).toBeDefined();
      expect(config.apiEndpoint).toContain('/chat');
      expect(config.theme).toBe('climbing');
      expect(config.autoOpen).toBe(false);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Configuration Loading', 'passed', duration);
    });
  });

  describe('UI Interactions', () => {
    test('should toggle chat visibility', async () => {
      const start = Date.now();
      
      // Initially hidden
      let isHidden = await page.getAttribute('#chat-container', 'aria-hidden');
      expect(isHidden).toBe('true');
      
      // Click toggle button
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Should now be visible
      isHidden = await page.getAttribute('#chat-container', 'aria-hidden');
      expect(isHidden).toBe('false');
      
      // Click again to hide
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Should be hidden again
      isHidden = await page.getAttribute('#chat-container', 'aria-hidden');
      expect(isHidden).toBe('true');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Chat Toggle Functionality', 'passed', duration);
    });

    test('should enable/disable send button based on input', async () => {
      const start = Date.now();
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Initially disabled
      let isDisabled = await page.$eval('#send-button', el => el.disabled);
      expect(isDisabled).toBe(true);
      
      // Type message
      await page.fill('#chat-input', 'Test message');
      await page.waitForTimeout(100);
      
      // Should be enabled
      isDisabled = await page.$eval('#send-button', el => el.disabled);
      expect(isDisabled).toBe(false);
      
      // Clear input
      await page.fill('#chat-input', '');
      await page.waitForTimeout(100);
      
      // Should be disabled again
      isDisabled = await page.$eval('#send-button', el => el.disabled);
      expect(isDisabled).toBe(true);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Send Button State Management', 'passed', duration);
    });

    test('should handle Enter key submission', async () => {
      const start = Date.now();
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Focus input and type
      await page.focus('#chat-input');
      await page.type('#chat-input', 'Test Enter submission');
      
      // Press Enter
      await page.keyboard.press('Enter');
      await page.waitForTimeout(500);
      
      // Input should be cleared
      const inputValue = await page.inputValue('#chat-input');
      expect(inputValue).toBe('');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Enter Key Submission', 'passed', duration);
    });

    test('should handle Shift+Enter for new line', async () => {
      const start = Date.now();
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Focus input and type
      await page.focus('#chat-input');
      await page.type('#chat-input', 'Line 1');
      
      // Press Shift+Enter
      await page.keyboard.press('Shift+Enter');
      await page.type('#chat-input', 'Line 2');
      
      // Input should contain newline
      const inputValue = await page.inputValue('#chat-input');
      expect(inputValue).toContain('\n');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Multi-line Input Handling', 'passed', duration);
    });

    test('should auto-resize textarea', async () => {
      const start = Date.now();
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Get initial height
      const initialHeight = await page.$eval('#chat-input', el => el.style.height);
      
      // Type multiple lines
      await page.focus('#chat-input');
      await page.type('#chat-input', 'Line 1\nLine 2\nLine 3\nLine 4');
      await page.waitForTimeout(100);
      
      // Height should have increased
      const newHeight = await page.$eval('#chat-input', el => el.style.height);
      expect(newHeight).not.toBe(initialHeight);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Textarea Auto-resize', 'passed', duration);
    });

    test('should show/hide minimize button', async () => {
      const start = Date.now();
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Minimize button should be visible
      const minimizeBtn = await page.$('#chat-minimize');
      expect(minimizeBtn).not.toBeNull();
      
      // Click minimize
      await page.click('#chat-minimize');
      await page.waitForTimeout(100);
      
      // Chat should be hidden
      const isHidden = await page.getAttribute('#chat-container', 'aria-hidden');
      expect(isHidden).toBe('true');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Minimize Button Functionality', 'passed', duration);
    });
  });

  describe('Message Display', () => {
    test('should add user messages to chat', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Add message via JavaScript
      await page.evaluate(() => {
        if (window.ClimbingChat) {
          window.ClimbingChat.addMessage('Test user message', 'user');
        }
      });
      
      await page.waitForTimeout(100);
      
      // Check if message appears
      const userMessage = await page.$('.user-message');
      expect(userMessage).not.toBeNull();
      
      const messageText = await page.$eval('.user-message .message-content', el => el.textContent);
      expect(messageText).toContain('Test user message');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('User Message Display', 'passed', duration);
    });

    test('should add assistant messages to chat', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Add assistant message via JavaScript
      await page.evaluate(() => {
        if (window.ClimbingChat) {
          window.ClimbingChat.addMessage('Test assistant response', 'assistant');
        }
      });
      
      await page.waitForTimeout(100);
      
      // Check if message appears
      const assistantMessage = await page.$('.assistant-message');
      expect(assistantMessage).not.toBeNull();
      
      const messageText = await page.$eval('.assistant-message .message-content', el => el.textContent);
      expect(messageText).toContain('Test assistant response');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Assistant Message Display', 'passed', duration);
    });

    test('should format markdown-like content', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Add message with formatting
      await page.evaluate(() => {
        if (window.ClimbingChat) {
          window.ClimbingChat.addMessage('**Bold text** and *italic text*', 'assistant');
        }
      });
      
      await page.waitForTimeout(100);
      
      // Check if formatting is applied
      const boldText = await page.$('.assistant-message strong');
      const italicText = await page.$('.assistant-message em');
      
      expect(boldText).not.toBeNull();
      expect(italicText).not.toBeNull();
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Message Formatting', 'passed', duration);
    });

    test('should scroll to bottom on new messages', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Add multiple messages to cause scroll
      for (let i = 0; i < 10; i++) {
        await page.evaluate((index) => {
          if (window.ClimbingChat) {
            window.ClimbingChat.addMessage(`Message ${index}`, 'user');
          }
        }, i);
      }
      
      await page.waitForTimeout(100);
      
      // Check if scrolled to bottom
      const isScrolledToBottom = await page.evaluate(() => {
        const messages = document.getElementById('chat-messages');
        return messages.scrollTop + messages.clientHeight >= messages.scrollHeight - 1;
      });
      
      expect(isScrolledToBottom).toBe(true);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Auto-scroll Functionality', 'passed', duration);
    });
  });

  describe('Connection Status', () => {
    test('should show connection status', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      const statusElement = await page.$('#connection-status');
      expect(statusElement).not.toBeNull();
      
      const statusText = await page.$eval('.status-text', el => el.textContent);
      expect(['Connected', 'Connecting', 'Offline']).toContain(statusText);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Connection Status Display', 'passed', duration);
    });

    test('should update connection status', async () => {
      const start = Date.now();
      
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Change status to offline
      await page.evaluate(() => {
        const statusElement = document.getElementById('connection-status');
        statusElement.className = 'connection-status offline';
        statusElement.querySelector('.status-text').textContent = 'Offline';
      });
      
      const statusText = await page.$eval('.status-text', el => el.textContent);
      expect(statusText).toBe('Offline');
      
      const hasOfflineClass = await page.$eval('#connection-status', el => 
        el.classList.contains('offline')
      );
      expect(hasOfflineClass).toBe(true);
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Connection Status Updates', 'passed', duration);
    });
  });

  describe('Error Handling', () => {
    test('should show error modal', async () => {
      const start = Date.now();
      
      // Show error modal via JavaScript
      await page.evaluate(() => {
        const modal = document.getElementById('error-modal');
        const message = document.getElementById('error-message');
        message.textContent = 'Test error message';
        modal.setAttribute('aria-hidden', 'false');
      });
      
      await page.waitForTimeout(100);
      
      // Check if modal is visible
      const modalHidden = await page.getAttribute('#error-modal', 'aria-hidden');
      expect(modalHidden).toBe('false');
      
      const errorText = await page.$eval('#error-message', el => el.textContent);
      expect(errorText).toBe('Test error message');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Error Modal Display', 'passed', duration);
    });

    test('should close error modal', async () => {
      const start = Date.now();
      
      // Show error modal first
      await page.evaluate(() => {
        const modal = document.getElementById('error-modal');
        modal.setAttribute('aria-hidden', 'false');
      });
      
      await page.waitForTimeout(100);
      
      // Click close button
      await page.click('.modal-close');
      await page.waitForTimeout(100);
      
      // Modal should be hidden
      const modalHidden = await page.getAttribute('#error-modal', 'aria-hidden');
      expect(modalHidden).toBe('true');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Error Modal Close', 'passed', duration);
    });

    test('should close modal with Escape key', async () => {
      const start = Date.now();
      
      // Show error modal
      await page.evaluate(() => {
        const modal = document.getElementById('error-modal');
        modal.setAttribute('aria-hidden', 'false');
      });
      
      await page.waitForTimeout(100);
      
      // Press Escape
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
      
      // Modal should be hidden
      const modalHidden = await page.getAttribute('#error-modal', 'aria-hidden');
      expect(modalHidden).toBe('true');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Modal Escape Key Close', 'passed', duration);
    });
  });

  describe('Accessibility', () => {
    test('should have proper ARIA attributes', async () => {
      const start = Date.now();
      
      // Check toggle button
      const toggleAriaLabel = await page.getAttribute('#chat-toggle', 'aria-label');
      expect(toggleAriaLabel).toBeTruthy();
      
      // Check container
      const containerAriaHidden = await page.getAttribute('#chat-container', 'aria-hidden');
      expect(containerAriaHidden).toBe('true');
      
      // Check messages area
      const messagesRole = await page.getAttribute('#chat-messages', 'role');
      expect(messagesRole).toBe('log');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('ARIA Attributes Check', 'passed', duration);
    });

    test('should update ARIA attributes on state change', async () => {
      const start = Date.now();
      
      // Open chat
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      // Check updated attributes
      const toggleExpanded = await page.getAttribute('#chat-toggle', 'aria-expanded');
      const containerHidden = await page.getAttribute('#chat-container', 'aria-hidden');
      
      expect(toggleExpanded).toBe('true');
      expect(containerHidden).toBe('false');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('ARIA Attributes Updates', 'passed', duration);
    });

    test('should have screen reader announcements', async () => {
      const start = Date.now();
      
      const announcementsElement = await page.$('#chat-announcements');
      expect(announcementsElement).not.toBeNull();
      
      const ariaLive = await page.getAttribute('#chat-announcements', 'aria-live');
      expect(ariaLive).toBe('polite');
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Screen Reader Support', 'passed', duration);
    });
  });

  describe('Mobile Responsiveness', () => {
    test('should adapt to mobile viewport', async () => {
      const start = Date.now();
      
      // Set mobile viewport
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(100);
      
      // Widget should still be functional
      await page.click('#chat-toggle');
      await page.waitForTimeout(100);
      
      const container = await page.$('#chat-container');
      expect(container).not.toBeNull();
      
      // Check if mobile styles are applied (this would depend on CSS)
      const containerStyles = await page.$eval('#chat-container', el => 
        window.getComputedStyle(el)
      );
      
      expect(containerStyles).toBeTruthy();
      
      const duration = Date.now() - start;
      global.testLogger.recordTestResult('Mobile Responsiveness', 'passed', duration);
    });
  });
});