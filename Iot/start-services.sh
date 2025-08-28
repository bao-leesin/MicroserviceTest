#!/bin/bash
echo "Starting IoT Platform Services with Docker..."
echo

echo "Step 1: Building Docker containers..."
docker-compose build

echo "Step 2: Starting Docker containers..."
docker-compose up -d

echo "Step 3: Waiting for services to initialize..."
sleep 10

echo "Step 4: Services are running!"
echo
echo "InfluxDB: http://localhost:8086 (admin/password123)"
echo "MongoDB: mongodb://localhost:27017"
echo "MQTT Broker: localhost:1883"
echo "RabbitMQ Management: http://localhost:15672 (admin/adminpassword)"
echo
echo "Use the following command to stop the services:"
echo "  docker-compose down"
echo
echo "To view logs:"
echo "  docker-compose logs -f"
