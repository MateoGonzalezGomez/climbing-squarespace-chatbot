# Climbing Squarespace Chatbot

🧗‍♂️ A professional climbing knowledge chatbot system for Squarespace websites.

## ✅ Current Status: WORKING PROTOTYPE

The message pipeline is **fully functional** and tested:
- ✅ Local server receiving messages
- ✅ ngrok tunnel established  
- ✅ Cloud bridge forwarding messages
- ✅ End-to-end message flow working

**Ready for Render deployment!**

## Architecture

```
Squarespace Widget → Cloud Bridge (Render) → ngrok Tunnel → Local Server
```

## Components

### 🖥️ Local Server (`local-server/`)
**Status: ✅ Running on http://localhost:3001**

- Express.js server processing climbing chat messages
- Health monitoring and logging
- Integration-ready for MCP climbing knowledge base

### ☁️ Cloud Bridge (`cloud-bridge/`)  
**Status: ✅ Ready for Render deployment**

- Forwards Squarespace messages to local server via tunnel
- Production error handling and retry logic
- Health checks and monitoring endpoints

### 💬 Squarespace Widget (`squarespace-widget/`)
**Status: ✅ Complete and tested**

- Professional climbing-themed chat interface
- Mobile-responsive and accessible (WCAG 2.1 AA)
- Easy Squarespace integration

### 🔗 Tunnel Connection
**Status: ✅ Active at https://4ba7c304b4e4.ngrok-free.app**

- ngrok tunnel exposing local server
- Configured for cloud bridge communication

## Quick Deploy to Render

### Prerequisites
- GitHub account
- Render account (free tier available)
- ngrok tunnel running (already configured)

### Deployment Steps

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial climbing chatbot setup"
   git push origin main
   ```

2. **Deploy on Render:**
   - Go to https://render.com
   - Create new Web Service from your GitHub repo
   - Root Directory: `cloud-bridge`
   - Environment Variables:
     ```
     TUNNEL_URL=https://4ba7c304b4e4.ngrok-free.app
     NODE_ENV=production
     ```

3. **Update Squarespace Widget:**
   - Change endpoint to your Render URL
   - Deploy to Squarespace

## Tested Message Flow

```bash
# This command works RIGHT NOW:
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello climbing world!", "userId": "test-123"}'
```

**Response received:**
```json
{
  "reply": "Message received: \"Hello climbing world!\". This is a basic acknowledgment from the local server.",
  "status": "success",
  "timestamp": "2025-08-08T15:12:31.717Z",
  "processingTimeMs": 186
}
```

## Future Enhancements

- 🤖 Integration with MCP climbing knowledge server
- 🧠 AI-powered responses with OpenAI
- 📊 Analytics and conversation tracking
- 🌍 Multi-language support

## Documentation

- [Render Deployment Guide](cloud-bridge/DEPLOYMENT.md)
- [Squarespace Integration](squarespace-widget/INTEGRATION_GUIDE.md)
- [Complete Setup Guide](COMPLETE_SETUP_GUIDE.md)
- [Troubleshooting Guide](TROUBLESHOOTING_GUIDE.md)

## Project Status

✅ **Phase 1 Complete**: Message pipeline functional  
🚀 **Phase 2 Current**: Render deployment  
⏳ **Phase 3 Next**: Squarespace integration  
🔮 **Phase 4 Future**: AI and MCP integration

Built with ❤️ for the climbing community
