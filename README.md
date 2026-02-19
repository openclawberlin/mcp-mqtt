# 🌉 MCP-MQTT Bridge Server

A Model Context Protocol (MCP) server that bridges AI assistants to MQTT brokers, enabling real-time IoT device interaction through natural language.

## Features

- **4 MCP Tools**: publish, subscribe, list topics, get latest messages
- **2 MCP Resources**: device listing and per-device status
- **In-memory cache**: stores the latest message per topic for instant retrieval
- **Auto-discovery**: subscribes to `#` wildcard to discover all topics
- **IoT Simulator**: generates fake sensor data for demos

## Quick Start

```bash
# Install dependencies
npm install

# Build
npm run build

# Start the MCP server (connects via stdio)
npm start

# In another terminal, run the simulator (requires a local MQTT broker)
npm run simulator
```

### Running a local MQTT broker

```bash
# Using Docker (easiest)
docker run -d --name mosquitto -p 1883:1883 eclipse-mosquitto:2 \
  mosquitto -c /mosquitto-no-auth.conf

# Or install mosquitto locally
brew install mosquitto && mosquitto
```

## MCP Tools

| Tool | Description |
|------|-------------|
| `mqtt_publish` | Publish a message to any MQTT topic |
| `mqtt_subscribe` | Subscribe and collect messages for a duration |
| `mqtt_list_topics` | Show all discovered topics from the cache |
| `mqtt_get_latest` | Get the last cached message for a topic |

## MCP Resources

| URI | Description |
|-----|-------------|
| `mqtt://devices` | List all discovered devices |
| `mqtt://device/{id}/status` | Last known status of a specific device |

## Configuration

Environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `MQTT_BROKER_URL` | `mqtt://localhost:1883` | MQTT broker URL |
| `MQTT_USERNAME` | — | Optional auth username |
| `MQTT_PASSWORD` | — | Optional auth password |

## Claude Desktop Integration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "mqtt": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-mqtt/dist/index.js"],
      "env": {
        "MQTT_BROKER_URL": "mqtt://localhost:1883"
      }
    }
  }
}
```

## Demo Scenario

1. Start a local MQTT broker
2. Run the simulator: `npm run simulator`
3. Connect Claude Desktop to the MCP server
4. Try prompts like:
   - *"What IoT devices are online?"*
   - *"What's the temperature in the kitchen?"*
   - *"Subscribe to the motion sensor for 10 seconds"*
   - *"Turn on the greenhouse fan"* → publishes to a topic
   - *"Show me all MQTT topics"*

## Project Structure

```
mcp-mqtt/
├── src/
│   ├── index.ts          # MCP server entry point
│   ├── mqtt-client.ts    # MQTT connection + topic discovery
│   ├── tools.ts          # MCP tool definitions
│   ├── resources.ts      # MCP resource definitions
│   └── cache.ts          # In-memory message cache
├── simulator/
│   └── devices.ts        # Fake IoT device simulator
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
