# IoT Management Platform

A comprehensive IoT management platform built with NestJS, focusing on device connectivity, telemetry handling, and command distribution.

## Primary Responsibilities

- **Manage device connections (WebSocket / MQTT / REST fallback)**
- **Handle device heartbeats and telemetry**
- **Deliver commands & playlists to devices**
- **Cache/maintain current playlist/device state locally** (works even if CMS is down)
- **Forward telemetry/events to other services**

## Communication Patterns

### IoT ⇆ CMS

**Inbound (from CMS → IoT):**
- API calls (via API Gateway) to push commands:
  - `POST /devices/{id}/commands` → IoT forwards to device
- Events via MQ when playlists are updated:
  - `playlist.updated` event → IoT updates local cache

**Outbound (from IoT → CMS):**
- Telemetry events published to MQ (`telemetry.new`) → CMS or Analytics Service consumes
- Status updates (device online/offline, errors) → via MQ or REST callback

### IoT ⇆ Device (external clients)

**Protocols:**
- MQTT (lightweight, pub/sub, real IoT)
- WebSocket (if device is a browser or constrained env)
- REST fallback (GET /playlist, POST /telemetry)

**Communication Flow:**
- Device → IoT: telemetry, heartbeat, "I'm alive"
- IoT → Device: commands, playlists, media URLs

## Example Flows

### Device Login & Connection

1. Device connects via MQTT/WebSocket
2. Sends device ID
3. If valid → keep connection alive, start heartbeat
4. If invalid → disconnect device

### Playlist Update

1. CMS updates playlist for Device123
2. CMS publishes event → `playlist.updated` {deviceId: 123, playlist: [...]}
3. IoT consumes event, updates cache for Device123
4. When Device123 polls GET /playlist → IoT returns cached playlist

### Telemetry Reporting

1. Device sends telemetry → IoT Service
2. IoT stores in TimeDB (for local durability)
3. IoT publishes `telemetry.new` event → CMS/Analytics consumes

## Technology Stack

- **Backend Framework**: NestJS
- **Message Queue**: RabbitMQ (for event communication with CMS/Analytics)
- **Telemetry Storage**: TimescaleDB (Postgres extension)
- **Device Protocols**:
  - MQTT for lightweight IoT communication
  - WebSocket for real-time bidirectional communication
  - REST API for fallback and administrative tasks
- **Device State**: MongoDB for device registry and playlist cache

## Key Components

- **Devices Module**: Manages device registration, status, and connection tracking
- **Commands Module**: Handles command delivery to devices
- **Playlist Module**: Manages playlist distribution to devices
- **Telemetry Module**: Processes and stores device telemetry data
- **MQTT Module**: Handles MQTT communications
- **WebSocket Module**: Manages WebSocket connections

## Getting Started

### Prerequisites

- Node.js (v14+)
- MongoDB
- TimescaleDB or InfluxDB
- RabbitMQ
- MQTT Broker (like Mosquitto)

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/iot-management-platform.git
cd iot-management-platform
```

2. Install dependencies
```bash
npm install
```

3. Configure environment variables
Create a `.env` file in the root directory with the following content:
```
# Server
PORT=3000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/iot-platform

# InfluxDB
INFLUXDB_HOST=localhost
INFLUXDB_PORT=8086
INFLUXDB_ORG=iot-org
INFLUXDB_BUCKET=iot_telemetry
INFLUXDB_TOKEN=my-super-secret-auth-token

# MQTT
MQTT_BROKER_URL=mqtt://localhost:1883
MQTT_USERNAME=
MQTT_PASSWORD=

# RabbitMQ
RABBITMQ_URL=amqp://admin:adminpassword@localhost:5672
RABBITMQ_QUEUE=iot_queue

# JWT
JWT_SECRET=your-secret-key
```

### Using Docker

This project includes a Docker Compose configuration for quickly setting up all required services.

1. Start all services using the provided script:
```bash
# On Windows
.\start-services.bat

# On Linux/Mac
chmod +x start-services.sh
./start-services.sh
```

This will start:
- InfluxDB: http://localhost:8086 (admin/password123)
- MongoDB: mongodb://localhost:27017
- MQTT Broker: localhost:1883
- RabbitMQ: http://localhost:15672 (admin/adminpassword)

2. Start the application
```bash
npm run start:dev
```

## API Endpoints

### Auth

- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login and get JWT token
- `GET /auth/profile` - Get user profile (authenticated)

### Devices

- `GET /devices` - Get all devices
- `GET /devices/:id` - Get device by ID
- `POST /devices` - Create a new device
- `PATCH /devices/:id` - Update a device
- `DELETE /devices/:id` - Delete a device
- `POST /devices/:id/command` - Send command to a device

### Playlists

- `GET /playlists` - Get all playlists
- `GET /playlists/:id` - Get playlist by ID
- `POST /playlists` - Create a new playlist
- `PATCH /playlists/:id` - Update a playlist
- `DELETE /playlists/:id` - Delete a playlist
- `POST /playlists/:id/assign/:deviceId` - Assign playlist to device
- `DELETE /playlists/:id/assign/:deviceId` - Remove playlist from device

### Telemetry

- `GET /telemetry/:deviceId` - Get latest telemetry for a device
- `GET /telemetry/:deviceId/:metric` - Get specific metric data for a device

## MQTT Topics

### Device Topics

- `device/+/status` - Device status updates
- `device/+/telemetry` - Device telemetry data
- `device/+/command` - Commands sent to devices
- `device/+/response` - Device responses to commands
- `device/+/config` - Device configuration updates
- `device/+/playlist` - Playlist updates for devices

## License

This project is licensed under the MIT License - see the LICENSE file for details.
