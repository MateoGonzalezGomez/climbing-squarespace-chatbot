# Climbing Chatbot Local Server

A minimal Express.js server for receiving and processing messages from Squarespace chatbot widget.

## Features

- Express server running on port 3001
- POST endpoint `/api/message` for receiving chatbot messages
- Health check endpoint `/health`
- CORS configuration for development
- Comprehensive request/response logging
- Basic error handling
- Graceful shutdown handling

## Setup Instructions

### Prerequisites

- Node.js 16+ installed
- npm or yarn package manager

### Installation

1. Navigate to the local-server directory:
```bash
cd E:\Projects\climbing-squarespace-chatbot\local-server
```

2. Install dependencies:
```bash
npm install
```

### Running the Server

#### Development Mode
```bash
npm run dev
```

#### Production Mode
```bash
npm start
```

The server will start on `http://localhost:3001`

### Testing the Server

Run the test script to verify all endpoints:
```bash
npm test
```

Or test manually:

#### Health Check
```bash
curl http://localhost:3001/health
```

#### Send a Message
```bash
curl -X POST http://localhost:3001/api/message \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello climbing bot!", "userId": "test123", "timestamp": "2023-12-01T10:00:00.000Z"}'
```

## API Endpoints

### GET `/health`
Returns server health status and basic information.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2023-12-01T10:00:00.000Z",
  "uptime": 123.45,
  "memory": {...},
  "port": 3001
}
```

### POST `/api/message`
Accepts chatbot messages from Squarespace.

**Request Body:**
```json
{
  "message": "What's the weather like for climbing?",
  "userId": "user123",
  "timestamp": "2023-12-01T10:00:00.000Z"
}
```

**Response:**
```json
{
  "reply": "Message received: \"What's the weather like for climbing?\". This is a basic acknowledgment from the local server.",
  "status": "success",
  "timestamp": "2023-12-01T10:00:00.000Z",
  "messageLength": 34,
  "processedBy": "local-server"
}
```

### GET `/`
Returns basic server information and available endpoints.

## Configuration

### Environment Variables

- `PORT`: Server port (default: 3001)
- `NODE_ENV`: Environment mode (development/production)

### CORS Configuration

Currently configured for:
- `http://localhost:3000` (local development)
- `https://*.squarespace.com` (Squarespace domains)
- `https://*.sqsp.com` (Squarespace domains)

## Logging

The server provides comprehensive logging:

- All incoming requests are logged with timestamp and IP
- Message content is logged for debugging
- Response data is logged
- Errors are logged with full details
- 404s and unhandled routes are logged

## Error Handling

- Input validation for required fields
- Global error handler for unhandled exceptions
- Proper HTTP status codes
- Development vs production error messages
- Graceful shutdown on SIGTERM/SIGINT

## Next Steps

This is a minimal server for establishing the message pipeline. Future enhancements will include:

- Integration with climbing knowledge AI
- Weather API integration
- Route recommendation system
- User session management
- Database integration
- Rate limiting
- Authentication

## File Structure

```
local-server/
├── package.json          # Dependencies and scripts
├── server.js            # Main Express server
├── README.md           # This file
└── test-endpoints.js   # Test script (run with npm test)
```