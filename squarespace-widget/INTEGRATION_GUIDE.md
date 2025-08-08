# Squarespace Integration Guide - Climbing Chat Widget

## Overview

This guide provides step-by-step instructions for integrating the Climbing Chat Widget into your Squarespace website. The widget provides an intelligent climbing assistant that can answer questions about techniques, safety, gear, and more.

## Prerequisites

- Active Squarespace website with Business plan or higher (required for custom code injection)
- Deployed cloud bridge server (see cloud-bridge directory for deployment instructions)
- Basic familiarity with Squarespace's developer tools

## Integration Methods

### Method 1: Code Injection (Recommended)

This method integrates the widget site-wide and is the most seamless approach.

#### Step 1: Add CSS Styles

1. In your Squarespace admin, go to **Design** → **Custom CSS**
2. Copy the entire contents of `chat-widget.css`
3. Paste into the Custom CSS area
4. Click **Save**

#### Step 2: Add JavaScript

1. Go to **Settings** → **Advanced** → **Code Injection**
2. In the **Header** section, add:

```html
<!-- Climbing Chat Widget Configuration -->
<script>
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-cloud-bridge.railway.app/chat',
  theme: 'climbing',
  position: 'bottom-right',
  autoOpen: false,
  welcomeMessage: true,
  maxMessageLength: 1000,
  typingDelay: 1000,
  retryAttempts: 3,
  offlineMessage: 'Chat is currently offline. Please try again later.'
};
</script>
```

3. In the **Footer** section, copy and paste the entire contents of `chat-client.js`
4. Click **Save**

#### Step 3: Add HTML Structure

1. Go to **Pages** → **Website Tools** → **Code Injection** (or add to a specific page)
2. In the **Footer** section, copy the HTML structure from `chat-widget.html` (everything inside the `<body>` tags)
3. Click **Save**

### Method 2: Code Block Integration

This method allows you to add the widget to specific pages only.

#### Step 1: Create a Code Block

1. Edit the page where you want the widget
2. Add a **Code Block** from the content blocks
3. Paste the complete contents of `chat-widget.html`
4. Include the CSS either inline or in Custom CSS
5. Save and publish

#### Step 2: Add JavaScript

1. Go to **Settings** → **Advanced** → **Code Injection**
2. Add the configuration and JavaScript as described in Method 1
3. Save changes

## Configuration Options

### Basic Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  // Your cloud bridge endpoint URL (REQUIRED)
  apiEndpoint: 'https://your-cloud-bridge.railway.app/chat',
  
  // Widget theme (climbing, minimal, custom)
  theme: 'climbing',
  
  // Position on screen (bottom-right, bottom-left)
  position: 'bottom-right',
  
  // Whether to auto-open chat on page load
  autoOpen: false,
  
  // Show welcome message on first load
  welcomeMessage: true
};
```

### Advanced Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  // Basic settings
  apiEndpoint: 'https://your-cloud-bridge.railway.app/chat',
  theme: 'climbing',
  position: 'bottom-right',
  autoOpen: false,
  welcomeMessage: true,
  
  // Message settings
  maxMessageLength: 1000,
  typingDelay: 1000, // Delay before showing assistant response (ms)
  
  // Connection settings
  retryAttempts: 3,
  timeout: 30000, // API timeout in milliseconds
  reconnectDelay: 5000, // Delay between reconnection attempts
  
  // Messaging
  offlineMessage: 'Chat is currently offline. Please try again later.',
  
  // Custom styling (optional)
  customColors: {
    primary: '#2c5530',
    secondary: '#4a7c59',
    accent: '#8fbc8f'
  }
};
```

## Customization

### Color Theme Customization

You can customize the widget colors by overriding CSS variables:

```css
/* Add to Custom CSS */
:root {
  --climbing-primary: #your-primary-color;
  --climbing-secondary: #your-secondary-color;
  --climbing-accent: #your-accent-color;
}
```

### Position Customization

```css
/* Custom positioning */
.chat-widget {
  bottom: 20px !important;
  right: 20px !important;
  /* or left: 20px !important; for left side */
}
```

### Mobile Customization

```css
/* Mobile-specific adjustments */
@media (max-width: 480px) {
  .chat-container {
    width: calc(100vw - 20px) !important;
    height: 70vh !important;
  }
}
```

## Testing Your Integration

### Pre-Launch Checklist

- [ ] Widget appears on all intended pages
- [ ] Chat opens/closes properly
- [ ] Messages send and receive responses
- [ ] Mobile layout works correctly
- [ ] Accessibility features function (keyboard navigation)
- [ ] Error handling works with invalid endpoints
- [ ] Connection status updates appropriately

### Test Messages

Try these sample messages to verify functionality:

```
What climbing knots should I know for sport climbing?
Tell me about belaying safety and proper technique.
How do I maintain my climbing gear?
What are the different types of climbing holds?
Explain the grading systems for climbing routes.
What safety equipment do I need for outdoor climbing?
```

## Troubleshooting

### Common Issues

**Widget doesn't appear:**
- Check that Business plan or higher is active
- Verify code is in correct Code Injection sections
- Check browser console for JavaScript errors

**Widget appears but doesn't function:**
- Verify cloud bridge endpoint URL is correct and accessible
- Check network connectivity
- Look for console errors

**Styling issues:**
- Ensure CSS is added to Custom CSS section
- Check for conflicting styles from your theme
- Verify CSS specificity

**Mobile layout problems:**
- Test on actual mobile devices, not just browser resize
- Check viewport meta tag is present
- Review mobile-specific CSS

### Debug Mode

For development/testing, you can enable debug mode:

```javascript
// Add to configuration for debugging
window.CLIMBING_CHAT_CONFIG.debug = true;
```

This will:
- Log API requests and responses
- Show additional status information
- Expose widget state in browser console

## Security Considerations

### Best Practices

1. **HTTPS Only**: Ensure your cloud bridge uses HTTPS
2. **CORS Configuration**: Configure your cloud bridge to accept requests only from your domain
3. **Rate Limiting**: Implement rate limiting on your cloud bridge
4. **Input Validation**: The widget handles basic input validation, but your API should also validate
5. **Content Filtering**: Consider implementing content filtering for inappropriate messages

### Content Security Policy

If your site uses CSP, you may need to add:

```html
<meta http-equiv="Content-Security-Policy" 
      content="connect-src 'self' https://your-cloud-bridge.railway.app;">
```

## Performance Optimization

### Loading Performance

- The widget is designed to load asynchronously
- CSS and JavaScript are minified for production
- Images use SVG for crisp display at any size

### Runtime Performance

- Messages are stored in memory only (not localStorage for privacy)
- Automatic cleanup of old messages after 50+ messages
- Efficient DOM updates using modern JavaScript

## Maintenance

### Regular Maintenance Tasks

1. **Monitor API Usage**: Check cloud bridge logs and usage
2. **Update Dependencies**: Keep the widget code updated
3. **Test Functionality**: Regular testing across devices and browsers
4. **Review Analytics**: Monitor user engagement with the chat

### Updates and Versions

The widget follows semantic versioning:
- Major versions: Breaking changes requiring code updates
- Minor versions: New features, backward compatible
- Patch versions: Bug fixes and minor improvements

Current version: 1.0.0

## Support

### Getting Help

1. Check the demo page for testing functionality
2. Review browser console for error messages
3. Verify cloud bridge server status and logs
4. Test with different network conditions

### Common Support Questions

**Q: Can I use this without the Business plan?**
A: No, custom code injection requires Squarespace Business plan or higher.

**Q: Will this affect my site's loading speed?**
A: The widget is optimized for minimal impact and loads asynchronously.

**Q: Can I customize the assistant's responses?**
A: Yes, but that's configured in the cloud bridge server, not the widget.

**Q: Is the chat data stored?**
A: Message history is stored only in memory during the session for privacy.

### Need More Help?

- Review the cloud bridge documentation for API-related issues
- Check Squarespace documentation for platform-specific questions
- Test using the included demo.html file

## Advanced Integration

### Multiple Widgets

You can have different widget configurations for different pages:

```javascript
// Page-specific configuration
if (window.location.pathname === '/climbing-courses') {
  window.CLIMBING_CHAT_CONFIG.welcomeMessage = false;
  window.CLIMBING_CHAT_CONFIG.autoOpen = true;
}
```

### Analytics Integration

Track widget usage with Google Analytics:

```javascript
// Add to chat-client.js or custom code
function trackChatEvent(action, label) {
  if (typeof gtag !== 'undefined') {
    gtag('event', action, {
      event_category: 'Chat Widget',
      event_label: label
    });
  }
}

// Example usage (add to widget code)
// trackChatEvent('chat_opened', 'user_interaction');
// trackChatEvent('message_sent', message.substring(0, 50));
```

### Custom Event Handling

Listen for widget events:

```javascript
document.addEventListener('chatWidgetReady', function() {
  console.log('Chat widget is ready');
});

document.addEventListener('chatOpened', function() {
  console.log('User opened chat');
});

document.addEventListener('messageSent', function(event) {
  console.log('Message sent:', event.detail.message);
});
```

---

**Congratulations!** You've successfully integrated the Climbing Chat Widget into your Squarespace website. Your visitors can now get expert climbing advice directly from your site.

For updates and additional documentation, check the project repository and cloud bridge documentation.