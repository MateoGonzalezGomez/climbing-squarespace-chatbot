/**
 * Climbing Chat Widget - Client JavaScript
 * Professional climbing chatbot for Squarespace integration
 * Handles UI interactions and API communication with cloud bridge
 */

(function() {
    'use strict';

    // ===================================
    // Configuration and Constants
    // ===================================
    
    const DEFAULT_CONFIG = {
        apiEndpoint: 'https://your-cloud-bridge.railway.app/chat',
        theme: 'climbing',
        position: 'bottom-right',
        autoOpen: false,
        welcomeMessage: true,
        maxMessageLength: 1000,
        typingDelay: 1000,
        retryAttempts: 3,
        offlineMessage: 'Chat is currently offline. Please try again later.',
        timeout: 30000, // 30 seconds
        reconnectDelay: 5000 // 5 seconds
    };

    // Merge user config with defaults
    const CONFIG = Object.assign({}, DEFAULT_CONFIG, window.CLIMBING_CHAT_CONFIG || {});

    // Chat state
    let chatState = {
        isOpen: false,
        isConnected: false,
        isTyping: false,
        isSending: false,
        retryCount: 0,
        messageHistory: [],
        currentSessionId: generateSessionId()
    };

    // DOM elements (will be cached after DOM loads)
    let elements = {};

    // ===================================
    // Utility Functions
    // ===================================

    /**
     * Generate a unique session ID
     */
    function generateSessionId() {
        return 'chat_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Format timestamp for display
     */
    function formatTime(timestamp) {
        const now = new Date();
        const messageTime = new Date(timestamp);
        const diffMinutes = Math.floor((now - messageTime) / (1000 * 60));
        
        if (diffMinutes < 1) {
            return 'Just now';
        } else if (diffMinutes < 60) {
            return `${diffMinutes} min ago`;
        } else if (diffMinutes < 1440) {
            const hours = Math.floor(diffMinutes / 60);
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        } else {
            return messageTime.toLocaleDateString();
        }
    }

    /**
     * Announce message to screen readers
     */
    function announceToScreenReader(message) {
        const announcements = document.getElementById('chat-announcements');
        if (announcements) {
            announcements.textContent = message;
            // Clear after a short delay
            setTimeout(() => {
                announcements.textContent = '';
            }, 1000);
        }
    }

    /**
     * Debounce function
     */
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    /**
     * Auto-resize textarea
     */
    function autoResizeTextarea(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }

    // ===================================
    // API Communication
    // ===================================

    /**
     * Send message to cloud bridge API
     */
    async function sendMessageToAPI(message) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), CONFIG.timeout);

        try {
            const response = await fetch(CONFIG.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Session-ID': chatState.currentSessionId
                },
                body: JSON.stringify({
                    message: message,
                    sessionId: chatState.currentSessionId,
                    timestamp: new Date().toISOString(),
                    userAgent: navigator.userAgent,
                    metadata: {
                        source: 'squarespace-widget',
                        version: '1.0.0'
                    }
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            // Reset retry count on successful response
            chatState.retryCount = 0;
            chatState.isConnected = true;
            updateConnectionStatus('connected');

            return data;

        } catch (error) {
            clearTimeout(timeoutId);
            console.error('Chat API Error:', error);
            
            chatState.isConnected = false;
            updateConnectionStatus('offline');

            if (error.name === 'AbortError') {
                throw new Error('Request timed out. Please try again.');
            } else if (error.message.includes('Failed to fetch')) {
                throw new Error('Network error. Please check your connection and try again.');
            } else {
                throw error;
            }
        }
    }

    /**
     * Handle API communication with retry logic
     */
    async function sendMessageWithRetry(message) {
        for (let i = 0; i < CONFIG.retryAttempts; i++) {
            try {
                chatState.retryCount = i;
                return await sendMessageToAPI(message);
            } catch (error) {
                console.warn(`Attempt ${i + 1} failed:`, error.message);
                
                if (i === CONFIG.retryAttempts - 1) {
                    // Final attempt failed
                    throw error;
                } else {
                    // Wait before retry
                    await new Promise(resolve => 
                        setTimeout(resolve, CONFIG.reconnectDelay * (i + 1))
                    );
                    updateConnectionStatus('connecting');
                }
            }
        }
    }

    // ===================================
    // UI Management
    // ===================================

    /**
     * Cache DOM elements
     */
    function cacheElements() {
        elements = {
            widget: document.getElementById('climbing-chat-widget'),
            toggle: document.getElementById('chat-toggle'),
            container: document.getElementById('chat-container'),
            minimizeBtn: document.getElementById('chat-minimize'),
            messages: document.getElementById('chat-messages'),
            input: document.getElementById('chat-input'),
            form: document.getElementById('chat-form'),
            sendButton: document.getElementById('send-button'),
            typingIndicator: document.getElementById('typing-indicator'),
            connectionStatus: document.getElementById('connection-status'),
            errorModal: document.getElementById('error-modal'),
            announcements: document.getElementById('chat-announcements')
        };
    }

    /**
     * Toggle chat visibility
     */
    function toggleChat() {
        chatState.isOpen = !chatState.isOpen;
        
        elements.toggle.setAttribute('aria-expanded', chatState.isOpen.toString());
        elements.container.setAttribute('aria-hidden', (!chatState.isOpen).toString());
        
        if (chatState.isOpen) {
            elements.toggle.setAttribute('aria-label', 'Close climbing chat assistant');
            // Focus on input when opening
            setTimeout(() => elements.input.focus(), 300);
            announceToScreenReader('Chat opened');
        } else {
            elements.toggle.setAttribute('aria-label', 'Open climbing chat assistant');
            announceToScreenReader('Chat closed');
        }
    }

    /**
     * Update connection status indicator
     */
    function updateConnectionStatus(status) {
        elements.connectionStatus.className = `connection-status ${status}`;
        
        const statusText = elements.connectionStatus.querySelector('.status-text');
        switch (status) {
            case 'connected':
                statusText.textContent = 'Connected';
                break;
            case 'connecting':
                statusText.textContent = 'Connecting...';
                break;
            case 'offline':
                statusText.textContent = 'Offline';
                break;
        }
    }

    /**
     * Show typing indicator
     */
    function showTypingIndicator() {
        if (chatState.isTyping) return;
        
        chatState.isTyping = true;
        elements.typingIndicator.setAttribute('aria-hidden', 'false');
        elements.messages.scrollTop = elements.messages.scrollHeight;
    }

    /**
     * Hide typing indicator
     */
    function hideTypingIndicator() {
        if (!chatState.isTyping) return;
        
        chatState.isTyping = false;
        elements.typingIndicator.setAttribute('aria-hidden', 'true');
    }

    /**
     * Add message to chat
     */
    function addMessage(content, type = 'assistant', timestamp = new Date()) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;
        messageDiv.setAttribute('role', 'article');

        const avatarDiv = document.createElement('div');
        avatarDiv.className = 'message-avatar';
        
        // Different icons for user vs assistant
        const iconSVG = type === 'user' 
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/></svg>';
        
        avatarDiv.innerHTML = iconSVG;

        const contentDiv = document.createElement('div');
        contentDiv.className = 'message-content';
        
        // Process content (handle markdown-like formatting)
        const processedContent = processMessageContent(content);
        contentDiv.innerHTML = processedContent;

        const timeDiv = document.createElement('time');
        timeDiv.className = 'message-time';
        timeDiv.setAttribute('datetime', timestamp.toISOString());
        timeDiv.textContent = formatTime(timestamp);

        messageDiv.appendChild(avatarDiv);
        messageDiv.appendChild(contentDiv);
        messageDiv.appendChild(timeDiv);

        elements.messages.appendChild(messageDiv);
        elements.messages.scrollTop = elements.messages.scrollHeight;

        // Store in history
        chatState.messageHistory.push({
            content,
            type,
            timestamp: timestamp.toISOString()
        });

        // Announce new messages to screen readers
        if (type === 'assistant') {
            announceToScreenReader(`Assistant: ${content.substring(0, 100)}${content.length > 100 ? '...' : ''}`);
        }
    }

    /**
     * Process message content (simple markdown-like formatting)
     */
    function processMessageContent(content) {
        let processed = escapeHtml(content);
        
        // Simple formatting replacements
        processed = processed
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
            .replace(/\*(.*?)\*/g, '<em>$1</em>') // Italic
            .replace(/`(.*?)`/g, '<code>$1</code>') // Inline code
            .replace(/\n/g, '<br>'); // Line breaks

        // Simple list handling
        const lines = processed.split('<br>');
        let inList = false;
        let listItems = [];
        let result = [];

        for (let line of lines) {
            const trimmed = line.trim();
            if (trimmed.match(/^[-*•]\s/)) {
                if (!inList) {
                    inList = true;
                    listItems = [];
                }
                listItems.push(`<li>${trimmed.replace(/^[-*•]\s/, '')}</li>`);
            } else {
                if (inList) {
                    result.push(`<ul>${listItems.join('')}</ul>`);
                    inList = false;
                    listItems = [];
                }
                if (trimmed) {
                    result.push(`<p>${trimmed}</p>`);
                }
            }
        }

        if (inList) {
            result.push(`<ul>${listItems.join('')}</ul>`);
        }

        return result.length > 0 ? result.join('') : `<p>${processed}</p>`;
    }

    /**
     * Show error modal
     */
    function showErrorModal(message) {
        const modal = elements.errorModal;
        const messageElement = document.getElementById('error-message');
        
        messageElement.textContent = message;
        modal.setAttribute('aria-hidden', 'false');
        
        // Focus on close button for accessibility
        const closeButton = modal.querySelector('.modal-close');
        setTimeout(() => closeButton.focus(), 100);
    }

    /**
     * Close error modal
     */
    function closeErrorModal() {
        elements.errorModal.setAttribute('aria-hidden', 'true');
        // Return focus to input
        elements.input.focus();
    }

    /**
     * Update send button state
     */
    function updateSendButton(loading = false) {
        chatState.isSending = loading;
        elements.sendButton.disabled = loading || elements.input.value.trim().length === 0;
        
        if (loading) {
            elements.sendButton.classList.add('loading');
            elements.sendButton.setAttribute('aria-label', 'Sending message...');
        } else {
            elements.sendButton.classList.remove('loading');
            elements.sendButton.setAttribute('aria-label', 'Send message');
        }
    }

    // ===================================
    // Event Handlers
    // ===================================

    /**
     * Handle chat form submission
     */
    async function handleFormSubmit(event) {
        event.preventDefault();
        
        const message = elements.input.value.trim();
        if (!message || chatState.isSending) return;

        // Add user message immediately
        addMessage(message, 'user');
        
        // Clear and disable input
        elements.input.value = '';
        elements.input.style.height = 'auto';
        updateSendButton(true);

        // Show typing indicator
        showTypingIndicator();

        try {
            // Send to API
            const response = await sendMessageWithRetry(message);
            
            // Hide typing indicator
            hideTypingIndicator();
            
            // Add assistant response
            if (response && response.response) {
                // Simulate realistic typing delay
                setTimeout(() => {
                    addMessage(response.response, 'assistant');
                    updateSendButton(false);
                }, CONFIG.typingDelay);
            } else {
                throw new Error('Invalid response format from server');
            }

        } catch (error) {
            hideTypingIndicator();
            updateSendButton(false);
            
            console.error('Failed to send message:', error);
            
            // Show error message in chat
            addMessage(
                `Sorry, I'm having trouble connecting right now. ${error.message || CONFIG.offlineMessage}`,
                'assistant'
            );
            
            // Show error modal for serious errors
            if (chatState.retryCount >= CONFIG.retryAttempts - 1) {
                showErrorModal(`Unable to connect to the climbing assistant. Please check your internet connection and try again.`);
            }
        }
    }

    /**
     * Handle input changes
     */
    function handleInputChange() {
        autoResizeTextarea(elements.input);
        updateSendButton();
    }

    /**
     * Handle input keypress
     */
    function handleInputKeyPress(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleFormSubmit(event);
        }
    }

    /**
     * Handle window resize
     */
    function handleWindowResize() {
        // Adjust chat position on mobile if needed
        if (window.innerWidth <= 480) {
            // Mobile adjustments handled via CSS
        }
    }

    // ===================================
    // Initialization
    // ===================================

    /**
     * Initialize chat widget
     */
    function initializeChat() {
        // Cache DOM elements
        cacheElements();

        // Check if elements exist
        if (!elements.widget) {
            console.error('Chat widget element not found');
            return;
        }

        // Set up event listeners
        elements.toggle.addEventListener('click', toggleChat);
        elements.minimizeBtn.addEventListener('click', toggleChat);
        elements.form.addEventListener('submit', handleFormSubmit);
        elements.input.addEventListener('input', debounce(handleInputChange, 100));
        elements.input.addEventListener('keypress', handleInputKeyPress);
        
        // Modal event listeners
        const modalCloseButtons = elements.errorModal.querySelectorAll('.modal-close, .btn');
        modalCloseButtons.forEach(button => {
            button.addEventListener('click', closeErrorModal);
        });

        // Close modal on escape key
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && elements.errorModal.getAttribute('aria-hidden') === 'false') {
                closeErrorModal();
            }
        });

        // Window resize handler
        window.addEventListener('resize', debounce(handleWindowResize, 250));

        // Initialize connection status
        updateConnectionStatus('connected');
        chatState.isConnected = true;

        // Auto-open if configured
        if (CONFIG.autoOpen) {
            setTimeout(() => toggleChat(), 1000);
        }

        // Set up periodic connection check
        setInterval(checkConnection, 30000); // Check every 30 seconds

        console.log('Climbing chat widget initialized successfully');
    }

    /**
     * Check connection status
     */
    async function checkConnection() {
        if (chatState.isSending) return; // Don't check while sending

        try {
            updateConnectionStatus('connecting');
            
            const response = await fetch(CONFIG.apiEndpoint.replace('/chat', '/health'), {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
                timeout: 5000
            });

            if (response.ok) {
                chatState.isConnected = true;
                updateConnectionStatus('connected');
            } else {
                throw new Error('Health check failed');
            }
        } catch (error) {
            chatState.isConnected = false;
            updateConnectionStatus('offline');
        }
    }

    // ===================================
    // Global Functions (for modal buttons)
    // ===================================

    window.closeErrorModal = closeErrorModal;

    // ===================================
    // Start Everything When DOM is Ready
    // ===================================

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeChat);
    } else {
        initializeChat();
    }

    // ===================================
    // Export for debugging (development only)
    // ===================================

    if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
        window.ClimbingChat = {
            state: chatState,
            config: CONFIG,
            elements: elements,
            addMessage: addMessage,
            sendMessage: sendMessageWithRetry
        };
    }

})();