# Configuration Guide - Climbing Chat Widget

## Overview

This guide covers all configuration options for the Climbing Chat Widget, from basic setup to advanced customization. The widget is designed to be flexible and adaptable to different Squarespace sites and climbing businesses.

## Basic Configuration

### Essential Settings

The minimum configuration required for the widget to function:

```javascript
window.CLIMBING_CHAT_CONFIG = {
  // REQUIRED: Your cloud bridge endpoint
  apiEndpoint: 'https://your-cloud-bridge.railway.app/chat'
};
```

### Recommended Basic Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  // Cloud bridge endpoint (REQUIRED)
  apiEndpoint: 'https://your-cloud-bridge.railway.app/chat',
  
  // Widget position (bottom-right | bottom-left)
  position: 'bottom-right',
  
  // Theme variant (climbing | minimal | custom)
  theme: 'climbing',
  
  // Auto-open chat on page load (true | false)
  autoOpen: false,
  
  // Show welcome message (true | false)
  welcomeMessage: true
};
```

## Complete Configuration Reference

### API Configuration

```javascript
{
  // Primary endpoint for chat messages
  apiEndpoint: 'https://your-domain.com/chat',
  
  // Health check endpoint (auto-generated if not specified)
  healthEndpoint: 'https://your-domain.com/health',
  
  // Request timeout in milliseconds
  timeout: 30000,
  
  // Number of retry attempts for failed requests
  retryAttempts: 3,
  
  // Delay between retry attempts (multiplied by attempt number)
  reconnectDelay: 5000,
  
  // Custom headers to send with requests
  customHeaders: {
    'X-API-Key': 'your-api-key',
    'X-Client-Version': '1.0.0'
  }
}
```

### UI/UX Configuration

```javascript
{
  // Widget position on screen
  position: 'bottom-right', // bottom-right | bottom-left
  
  // Visual theme
  theme: 'climbing', // climbing | minimal | custom
  
  // Auto-open behavior
  autoOpen: false, // true | false
  autoOpenDelay: 2000, // Delay before auto-opening (ms)
  
  // Welcome message
  welcomeMessage: true,
  welcomeText: 'Custom welcome message here',
  
  // Message behavior
  maxMessageLength: 1000,
  typingDelay: 1000, // Delay before showing response
  showTimestamps: true,
  
  // Animation settings
  animationDuration: 300, // CSS transition duration
  enableAnimations: true, // Set false for reduced motion
  
  // Sound notifications (if implemented)
  soundEnabled: false,
  notificationSound: '/path/to/sound.mp3'
}
```

### Accessibility Configuration

```javascript
{
  // Screen reader announcements
  announcements: true,
  
  // Keyboard navigation
  keyboardNavigation: true,
  
  // High contrast mode support
  highContrast: false,
  
  // Reduced motion support
  respectReducedMotion: true,
  
  // ARIA labels customization
  ariaLabels: {
    openButton: 'Open climbing chat assistant',
    closeButton: 'Close climbing chat assistant',
    sendButton: 'Send message',
    inputField: 'Type your climbing question',
    messageArea: 'Chat conversation'
  }
}
```

### Messaging Configuration

```javascript
{
  // Default messages
  offlineMessage: 'Chat is currently offline. Please try again later.',
  errorMessage: 'Sorry, I encountered an error. Please try again.',
  timeoutMessage: 'Request timed out. Please check your connection.',
  
  // Message formatting
  enableMarkdown: true, // Basic markdown support
  linkifyUrls: true, // Auto-convert URLs to links
  allowHtml: false, // For security, keep false
  
  // Message history
  maxHistoryLength: 50, // Maximum messages to keep in memory
  persistHistory: false, // Don't persist between sessions for privacy
  
  // Rate limiting (client-side)
  rateLimitMessages: 10, // Max messages per minute
  rateLimitWindow: 60000 // Rate limit window (ms)
}
```

### Advanced Configuration

```javascript
{
  // Development/Debug settings
  debug: false, // Enable debug logging
  verbose: false, // Detailed debug information
  
  // Performance settings
  lazyLoad: true, // Load widget asynchronously
  preconnect: true, // Preconnect to API domain
  
  // Security settings
  validateResponses: true, // Validate API response format
  sanitizeInput: true, // Sanitize user input
  
  // Analytics integration
  analytics: {
    enabled: false,
    provider: 'gtag', // gtag | dataLayer | custom
    events: {
      widgetLoaded: 'chat_widget_loaded',
      chatOpened: 'chat_opened',
      messageSent: 'message_sent',
      responseReceived: 'response_received'
    }
  },
  
  // Custom event callbacks
  callbacks: {
    onReady: function() { console.log('Widget ready'); },
    onOpen: function() { console.log('Chat opened'); },
    onClose: function() { console.log('Chat closed'); },
    onMessageSent: function(message) { console.log('Sent:', message); },
    onResponseReceived: function(response) { console.log('Received:', response); },
    onError: function(error) { console.error('Error:', error); }
  }
}
```

## Environment-Specific Configurations

### Development Environment

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'http://localhost:3000/chat',
  debug: true,
  verbose: true,
  timeout: 10000,
  retryAttempts: 1,
  autoOpen: true, // For testing
  welcomeMessage: true
};
```

### Staging Environment

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://staging-api.yourdomain.com/chat',
  debug: false,
  timeout: 30000,
  retryAttempts: 3,
  autoOpen: false,
  analytics: {
    enabled: false // Don't track in staging
  }
};
```

### Production Environment

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://api.yourdomain.com/chat',
  debug: false,
  timeout: 30000,
  retryAttempts: 3,
  autoOpen: false,
  analytics: {
    enabled: true,
    provider: 'gtag',
    events: {
      chatOpened: 'chat_opened',
      messageSent: 'climbing_question_asked',
      responseReceived: 'climbing_response_received'
    }
  },
  callbacks: {
    onError: function(error) {
      // Log to error tracking service
      if (typeof Sentry !== 'undefined') {
        Sentry.captureException(error);
      }
    }
  }
};
```

## Page-Specific Configuration

### Different Pages, Different Configs

```javascript
// Base configuration
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  theme: 'climbing',
  position: 'bottom-right'
};

// Page-specific overrides
if (window.location.pathname.includes('/courses')) {
  window.CLIMBING_CHAT_CONFIG.welcomeText = 'Ask me about our climbing courses!';
  window.CLIMBING_CHAT_CONFIG.autoOpen = true;
}

if (window.location.pathname.includes('/gear')) {
  window.CLIMBING_CHAT_CONFIG.welcomeText = 'Need help choosing climbing gear?';
}

if (window.location.pathname.includes('/contact')) {
  window.CLIMBING_CHAT_CONFIG.position = 'bottom-left';
}
```

### Mobile vs Desktop Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  // Mobile-specific settings
  ...(window.innerWidth <= 768 ? {
    position: 'bottom-right',
    autoOpen: false,
    animationDuration: 200 // Faster animations on mobile
  } : {
    position: 'bottom-right',
    autoOpen: false,
    animationDuration: 300
  })
};
```

## Theme Customization

### Custom Color Theme

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  theme: 'custom',
  customColors: {
    primary: '#1a4d2e',      // Your brand primary
    secondary: '#4f7942',     // Your brand secondary  
    accent: '#8fbc8f',        // Accent color
    background: '#ffffff',    // Chat background
    text: '#2d3748',         // Text color
    border: '#e2e8f0',       // Border color
    error: '#e53e3e',        // Error color
    success: '#38a169',      // Success color
    warning: '#d69e2e'       // Warning color
  }
};
```

### CSS Variable Override

```css
/* Add to your Custom CSS */
:root {
  /* Override default climbing theme colors */
  --climbing-primary: #your-primary-color;
  --climbing-secondary: #your-secondary-color;
  --climbing-accent: #your-accent-color;
  
  /* Override spacing */
  --spacing-base: 1rem;
  --border-radius: 0.5rem;
  
  /* Override typography */
  --font-family: 'Your Custom Font', sans-serif;
  --font-size-base: 1rem;
}
```

## Business-Specific Configurations

### Climbing Gym Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-gym-api.com/chat',
  theme: 'climbing',
  welcomeText: `Welcome to ${gymName}! I can help with:
    • Class schedules and registration
    • Membership information  
    • Route setting and grades
    • Equipment rental
    • Safety protocols`,
  customHeaders: {
    'X-Gym-Location': 'downtown-branch'
  },
  analytics: {
    enabled: true,
    events: {
      chatOpened: 'gym_chat_opened',
      membershipQuestion: 'membership_inquiry',
      classQuestion: 'class_inquiry'
    }
  }
};
```

### Outdoor Guiding Service Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-guiding-api.com/chat',
  theme: 'climbing',
  welcomeText: `Welcome to [Your Guiding Service]! Ask me about:
    • Multi-day climbing trips
    • Route recommendations
    • Weather and conditions
    • Gear requirements
    • Booking and availability`,
  customHeaders: {
    'X-Service-Type': 'outdoor-guiding'
  },
  callbacks: {
    onMessageSent: function(message) {
      // Track common inquiry types
      if (message.toLowerCase().includes('weather')) {
        gtag('event', 'weather_inquiry');
      }
      if (message.toLowerCase().includes('book') || message.toLowerCase().includes('reserve')) {
        gtag('event', 'booking_inquiry');
      }
    }
  }
};
```

### Climbing Shop Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-shop-api.com/chat',
  theme: 'climbing',
  welcomeText: `Welcome to [Your Shop]! I can help you find:
    • Climbing shoes and harnesses
    • Ropes and protection gear
    • Training equipment
    • Apparel and accessories
    • Gear recommendations by climbing type`,
  customHeaders: {
    'X-Shop-Location': 'main-store',
    'X-Inventory-Source': 'live'
  }
};
```

## Integration with Squarespace Features

### E-commerce Integration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  callbacks: {
    onResponseReceived: function(response) {
      // Check if response contains product recommendations
      if (response.products && response.products.length > 0) {
        // Track product recommendations
        gtag('event', 'products_recommended', {
          'products': response.products.join(',')
        });
      }
    }
  }
};
```

### Event/Calendar Integration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  customHeaders: {
    'X-Calendar-Source': 'squarespace-events'
  },
  callbacks: {
    onMessageSent: function(message) {
      if (message.toLowerCase().includes('class') || 
          message.toLowerCase().includes('event') ||
          message.toLowerCase().includes('schedule')) {
        gtag('event', 'calendar_inquiry');
      }
    }
  }
};
```

## Security Configuration

### HTTPS and CORS

```javascript
window.CLIMBING_CHAT_CONFIG = {
  // Always use HTTPS in production
  apiEndpoint: 'https://your-secure-api.com/chat',
  
  // Security headers
  customHeaders: {
    'X-Requested-With': 'XMLHttpRequest',
    'X-Client-Domain': window.location.hostname
  },
  
  // Validate responses
  validateResponses: true,
  
  // Don't log sensitive information
  debug: false
};
```

### Content Security Policy

If your site uses CSP, configure it to allow the widget:

```html
<meta http-equiv="Content-Security-Policy" 
      content="connect-src 'self' https://your-api-domain.com; 
               script-src 'self' 'unsafe-inline'; 
               style-src 'self' 'unsafe-inline';">
```

## Performance Configuration

### Optimize Loading

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  
  // Performance optimizations
  lazyLoad: true,          // Load widget when needed
  preconnect: true,        // Preconnect to API domain
  
  // Reduce initial payload
  welcomeMessage: false,   // Load welcome message on open
  
  // Efficient message handling
  maxHistoryLength: 25,    // Fewer messages in memory
  
  // Faster timeouts for better UX
  timeout: 15000,
  
  // Debounced typing indicators
  typingDelay: 800
};
```

### CDN Configuration

If serving widget files from a CDN:

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  
  // CDN settings
  staticAssetsUrl: 'https://cdn.your-domain.com/chat-widget/',
  
  // Cache busting
  version: '1.0.0',
  
  // Preload critical assets
  preloadAssets: [
    'https://cdn.your-domain.com/chat-widget/critical.css'
  ]
};
```

## Monitoring and Analytics

### Error Tracking

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  
  callbacks: {
    onError: function(error, context) {
      // Send to error tracking service
      if (typeof Sentry !== 'undefined') {
        Sentry.withScope(function(scope) {
          scope.setTag('component', 'chat-widget');
          scope.setContext('chat_context', context);
          Sentry.captureException(error);
        });
      }
      
      // Log to custom analytics
      if (typeof gtag !== 'undefined') {
        gtag('event', 'chat_error', {
          'error_type': error.name,
          'error_message': error.message
        });
      }
    }
  }
};
```

### Usage Analytics

```javascript
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-api.com/chat',
  
  analytics: {
    enabled: true,
    provider: 'gtag',
    events: {
      // Standard events
      widgetLoaded: 'chat_widget_loaded',
      chatOpened: 'chat_opened',
      messageSent: 'message_sent',
      
      // Custom climbing-specific events
      safetyQuestion: 'safety_question_asked',
      gearQuestion: 'gear_question_asked',
      techniqueQuestion: 'technique_question_asked',
      routeQuestion: 'route_question_asked'
    }
  },
  
  callbacks: {
    onMessageSent: function(message) {
      const lowerMessage = message.toLowerCase();
      
      // Categorize messages for analytics
      if (lowerMessage.includes('safety') || lowerMessage.includes('belay') || lowerMessage.includes('anchor')) {
        gtag('event', 'safety_question_asked');
      } else if (lowerMessage.includes('gear') || lowerMessage.includes('equipment') || lowerMessage.includes('rope')) {
        gtag('event', 'gear_question_asked');
      } else if (lowerMessage.includes('technique') || lowerMessage.includes('move') || lowerMessage.includes('climb')) {
        gtag('event', 'technique_question_asked');
      } else if (lowerMessage.includes('route') || lowerMessage.includes('grade') || lowerMessage.includes('rating')) {
        gtag('event', 'route_question_asked');
      }
    }
  }
};
```

## Configuration Validation

The widget includes built-in configuration validation. Invalid configurations will show warnings in the browser console:

```javascript
// This will show a warning
window.CLIMBING_CHAT_CONFIG = {
  // Missing required apiEndpoint
  theme: 'invalid-theme', // Invalid theme name
  retryAttempts: -1,      // Invalid negative value
  timeout: 'invalid'      // Invalid type
};
```

## Best Practices

### Configuration Management

1. **Environment Variables**: Use different configs for dev/staging/prod
2. **Validation**: Always validate your configuration before deployment
3. **Documentation**: Document any custom configurations for your team
4. **Testing**: Test all configuration changes thoroughly
5. **Monitoring**: Monitor widget performance and errors after config changes

### Security Best Practices

1. **API Keys**: Never expose API keys in client-side configuration
2. **HTTPS**: Always use HTTPS endpoints in production
3. **Validation**: Enable response validation
4. **Headers**: Use custom headers for authentication, not query parameters
5. **CORS**: Configure your API's CORS policy appropriately

### Performance Best Practices

1. **Lazy Loading**: Enable lazy loading for better page load times
2. **Timeouts**: Set reasonable timeouts to avoid hanging requests
3. **Retries**: Use exponential backoff for retry attempts
4. **Caching**: Consider caching common responses (server-side)
5. **Analytics**: Balance analytics detail with performance impact

---

This configuration guide covers all aspects of customizing the Climbing Chat Widget for your specific needs. Remember to test thoroughly after making any configuration changes, and monitor performance and user engagement to optimize your settings over time.