# Climbing Chat Widget for Squarespace

A professional, accessible chat widget designed specifically for climbing-related websites on Squarespace. This widget connects to your cloud bridge endpoint to provide intelligent climbing assistance to your visitors.

## ✨ Features

### 🎨 **Elegant Design**
- Clean, minimal styling that integrates seamlessly with Squarespace themes
- Professional climbing-themed color scheme
- Smooth animations and transitions
- Customizable themes and colors

### 📱 **Mobile-First Responsive**
- Optimized for all device sizes
- Touch-friendly interactions
- Adaptive layouts for mobile and desktop
- Consistent experience across platforms

### ♿ **Full Accessibility Support**
- WCAG 2.1 AA compliant
- Complete ARIA labeling
- Keyboard navigation support
- Screen reader compatibility
- High contrast mode support

### 🚀 **Advanced Features**
- Real-time typing indicators
- Connection status monitoring
- Automatic retry logic with exponential backoff
- Error handling and user feedback
- Message history management
- Configurable rate limiting

### 🔧 **Easy Integration**
- Simple Squarespace code injection setup
- No external dependencies
- Comprehensive configuration options
- Multiple integration methods
- Complete documentation

## 📁 File Structure

```
squarespace-widget/
├── chat-widget.html          # Complete HTML structure
├── chat-widget.css           # Elegant, minimal styling
├── chat-client.js           # JavaScript functionality
├── demo.html               # Demo and testing page
├── INTEGRATION_GUIDE.md    # Squarespace integration instructions
├── CONFIGURATION_GUIDE.md  # Complete configuration reference
└── README.md              # This file
```

## 🚀 Quick Start

### 1. Basic Integration

Add to your Squarespace site's **Code Injection**:

```html
<!-- Header -->
<script>
window.CLIMBING_CHAT_CONFIG = {
  apiEndpoint: 'https://your-cloud-bridge.railway.app/chat',
  theme: 'climbing',
  position: 'bottom-right'
};
</script>

<!-- Footer -->
<!-- Paste contents of chat-client.js here -->
```

Add to **Custom CSS**:
```css
/* Paste contents of chat-widget.css here */
```

Add to a **Code Block** or **Footer Code Injection**:
```html
<!-- Paste HTML structure from chat-widget.html here -->
```

### 2. Configuration

```javascript
window.CLIMBING_CHAT_CONFIG = {
  // Required: Your cloud bridge endpoint
  apiEndpoint: 'https://your-domain.com/chat',
  
  // Optional: Customize appearance
  theme: 'climbing',              // climbing | minimal | custom
  position: 'bottom-right',       // bottom-right | bottom-left
  autoOpen: false,               // Auto-open on page load
  welcomeMessage: true,          // Show welcome message
  
  // Optional: Behavior settings
  maxMessageLength: 1000,
  typingDelay: 1000,
  retryAttempts: 3,
  timeout: 30000
};
```

## 🎯 Use Cases

### 🧗‍♀️ **Climbing Gyms**
- Answer questions about classes, memberships, and facilities
- Provide route information and grades
- Help with equipment rental and purchases
- Share safety protocols and guidelines

### 🏔️ **Outdoor Guiding Services**
- Assist with trip planning and bookings
- Provide weather and route conditions
- Recommend appropriate gear
- Answer safety and technique questions

### 🛒 **Climbing Equipment Stores**
- Help customers choose the right gear
- Provide product recommendations
- Answer technical questions about equipment
- Assist with sizing and compatibility

### 📚 **Climbing Education Websites**
- Answer technique and training questions
- Provide safety information
- Explain climbing terminology
- Offer route suggestions

## 💡 Key Benefits

### For Visitors
- **Instant Help**: Get answers to climbing questions immediately
- **Expert Knowledge**: Access to comprehensive climbing information
- **24/7 Availability**: Always available when you need assistance
- **Easy to Use**: Intuitive interface works on any device

### For Website Owners
- **Increased Engagement**: Keep visitors on your site longer
- **Lead Generation**: Capture inquiries and potential customers
- **Customer Service**: Reduce support burden with automated assistance
- **Professional Image**: Modern, polished user experience

### For Developers
- **Easy Integration**: Simple setup process for Squarespace
- **Highly Configurable**: Customize every aspect of the widget
- **Well Documented**: Comprehensive guides and examples
- **Modern Code**: Built with current web standards and best practices

## 🔧 Configuration Options

### Basic Configuration
```javascript
{
  apiEndpoint: 'https://your-api.com/chat',  // Required
  theme: 'climbing',                         // Visual theme
  position: 'bottom-right',                  // Screen position
  autoOpen: false,                          // Auto-open behavior
  welcomeMessage: true                       // Welcome message
}
```

### Advanced Configuration
```javascript
{
  // API Settings
  timeout: 30000,                 // Request timeout (ms)
  retryAttempts: 3,              // Retry failed requests
  reconnectDelay: 5000,          // Delay between retries
  customHeaders: {},             // Custom API headers
  
  // UI Settings
  maxMessageLength: 1000,        // Character limit
  typingDelay: 1000,            // Response delay
  animationDuration: 300,        // Animation speed
  showTimestamps: true,          // Message timestamps
  
  // Accessibility
  announcements: true,           // Screen reader support
  keyboardNavigation: true,      // Keyboard controls
  highContrast: false,          // High contrast mode
  
  // Analytics
  analytics: {
    enabled: true,
    provider: 'gtag',
    events: { /* custom events */ }
  }
}
```

## 🎨 Customization

### Colors and Themes
```css
:root {
  --climbing-primary: #2c5530;    /* Deep forest green */
  --climbing-secondary: #4a7c59;  /* Mountain green */
  --climbing-accent: #8fbc8f;     /* Sage green */
}
```

### Custom Positioning
```css
.chat-widget {
  bottom: 20px !important;
  right: 20px !important;
}
```

### Mobile Customization
```css
@media (max-width: 480px) {
  .chat-container {
    width: calc(100vw - 20px) !important;
    height: 70vh !important;
  }
}
```

## 📱 Mobile Optimization

- **Responsive Layout**: Adapts to screen size automatically
- **Touch Interactions**: Optimized for mobile touch
- **Performance**: Efficient rendering on mobile devices
- **Accessibility**: Mobile screen reader support
- **Battery Conscious**: Minimal impact on device performance

## ♿ Accessibility Features

- **WCAG 2.1 AA Compliance**: Meets modern accessibility standards
- **Keyboard Navigation**: Full functionality without mouse
- **ARIA Labels**: Comprehensive labeling for assistive technology
- **Screen Reader Support**: Announces important updates
- **Focus Management**: Proper focus handling throughout widget
- **High Contrast Support**: Works with system accessibility settings

## 🔒 Security Features

- **Input Sanitization**: Prevents XSS attacks
- **HTTPS Only**: Secure communication with API
- **CORS Protection**: Configurable cross-origin policies
- **Rate Limiting**: Client-side request throttling
- **Error Handling**: Secure error messages without information leakage

## 📊 Analytics Integration

### Google Analytics 4
```javascript
analytics: {
  enabled: true,
  provider: 'gtag',
  events: {
    chatOpened: 'chat_opened',
    messageSent: 'climbing_question_asked',
    responseReceived: 'climbing_response_received'
  }
}
```

### Custom Event Tracking
```javascript
callbacks: {
  onMessageSent: function(message) {
    // Custom tracking logic
    gtag('event', 'chat_interaction', {
      'message_type': categorizeMessage(message)
    });
  }
}
```

## 🧪 Testing

### Demo Page
Open `demo.html` in your browser to:
- Test all widget functionality
- Verify responsive design
- Check accessibility features
- Configure and test different endpoints
- Preview before integration

### Testing Checklist
- [ ] Widget loads and displays correctly
- [ ] Chat opens and closes properly
- [ ] Messages send and receive responses
- [ ] Mobile layout works on actual devices
- [ ] Keyboard navigation functions
- [ ] Error handling works with invalid endpoints
- [ ] Screen reader announcements work
- [ ] Analytics tracking functions (if configured)

## 🚨 Troubleshooting

### Common Issues

**Widget doesn't appear**
- Verify Squarespace Business plan or higher
- Check Code Injection sections are correct
- Look for JavaScript errors in browser console

**Chat doesn't respond**
- Confirm cloud bridge endpoint URL is correct
- Verify cloud bridge server is running and accessible
- Check network connectivity and CORS settings

**Styling issues**
- Ensure CSS is added to Custom CSS section
- Check for conflicting styles from theme
- Verify CSS specificity

**Mobile problems**
- Test on actual devices, not just browser resize
- Check viewport meta tag
- Review mobile-specific CSS

### Debug Mode

Enable debug logging:
```javascript
window.CLIMBING_CHAT_CONFIG.debug = true;
```

## 📋 Requirements

### Squarespace
- Business plan or higher (required for Code Injection)
- Modern browser support (Chrome, Firefox, Safari, Edge)

### Cloud Bridge
- HTTPS endpoint with CORS configured
- JSON API following the expected format
- Health check endpoint (optional but recommended)

## 🔄 Updates and Versioning

Current Version: **1.0.0**

### Version History
- **1.0.0**: Initial release with full feature set
  - Complete Squarespace integration
  - Accessibility compliance
  - Mobile optimization
  - Comprehensive documentation

### Update Process
1. Review changelog for breaking changes
2. Test in staging environment
3. Update widget files
4. Clear browser caches
5. Verify functionality

## 🤝 Support

### Documentation
- **Integration Guide**: Step-by-step Squarespace setup
- **Configuration Guide**: Complete configuration reference
- **Demo Page**: Interactive testing environment

### Common Questions

**Q: Do I need a Squarespace Business plan?**
A: Yes, custom code injection requires Business plan or higher.

**Q: Will this slow down my website?**
A: No, the widget is optimized for minimal performance impact.

**Q: Can I customize the appearance?**
A: Yes, extensive customization options are available.

**Q: Is the chat data private?**
A: Message history is stored only in memory during the session.

**Q: Can I use this with other platforms besides Squarespace?**
A: Yes, but you'll need to adapt the integration method.

## 🏗️ Technical Details

### Performance
- **Lazy Loading**: Loads only when needed
- **Efficient DOM Updates**: Minimal reflows and repaints
- **Memory Management**: Automatic cleanup of old messages
- **Network Optimization**: Request deduplication and retry logic

### Browser Support
- Chrome 70+
- Firefox 65+
- Safari 12+
- Edge 79+
- Mobile browsers (iOS Safari, Chrome Mobile)

### Dependencies
- **None**: Pure vanilla JavaScript, no external libraries
- **Modern APIs**: Uses Fetch API, Promises, CSS Grid/Flexbox
- **Polyfills**: Not required for supported browsers

## 🎯 Roadmap

### Planned Features
- [ ] Voice message support
- [ ] File upload capability
- [ ] Multi-language support
- [ ] Advanced analytics dashboard
- [ ] Custom theme builder
- [ ] Integration with more platforms

### Feedback
We welcome feedback and feature requests! The widget is designed to be extensible and adaptable to different climbing business needs.

---

**Get Started Today!** 

Open `demo.html` to test the widget, then follow the Integration Guide to add it to your Squarespace website. Your climbing community will love having instant access to expert climbing knowledge and assistance.

For detailed setup instructions, see `INTEGRATION_GUIDE.md`.  
For complete configuration options, see `CONFIGURATION_GUIDE.md`.

---

*Built with ❤️ for the climbing community*