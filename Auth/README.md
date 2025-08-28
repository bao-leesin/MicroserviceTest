# Authentication and Authorization Service

A comprehensive auth service built with NestJS, MongoDB, and JWT.

## Features

- User Authentication (JWT)
- Role-Based Authorization
- User Management
- Password Management
- Audit Logging
- Token Refresh & Revocation

## Prerequisites

- Node.js (v14 or higher)
- MongoDB
- npm or yarn

## Setup

1. Clone the repository
2. Install dependencies:
```
npm install
```
3. Create environment variables (copy `.env.example` to `.env` and fill in the values)
4. Generate JWT keys:
```
mkdir -p keys
ssh-keygen -t rsa -b 4096 -m PEM -f keys/jwtRS256.key
openssl rsa -in keys/jwtRS256.key -pubout -outform PEM -out keys/jwtRS256.key.pub
```
5. Start the application:
```
npm run start:dev
```

## Environment Variables

The following environment variables need to be configured:

- `PORT` - The port number (default: 3000)
- `MONGODB_URI` - MongoDB connection URI
- `JWT_SECRET` - Secret key for JWT (for simple configs)
- `JWT_ACCESS_EXPIRATION` - Access token expiration time (default: 15m)
- `JWT_REFRESH_EXPIRATION` - Refresh token expiration time (default: 7d)
- `JWT_PRIVATE_KEY_PATH` - Path to the private key file for RS256
- `JWT_PUBLIC_KEY_PATH` - Path to the public key file for RS256

## API Routes

### Auth APIs

- `POST /api/auth/login` - Authenticate user
- `POST /api/auth/register` - Register new user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout and invalidate token
- `GET /api/auth/profile` - Get current user profile
- `POST /api/auth/change-password` - Change user password
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token

### User APIs

- `POST /api/users` - Create user
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete/disable user
- `GET /api/users` - List all users
- `POST /api/users/:id/roles` - Assign roles to user
- `DELETE /api/users/:id/roles/:roleId` - Remove role from user

### Role APIs

- `POST /api/roles` - Create role
- `GET /api/roles/:id` - Get role by ID
- `PUT /api/roles/:id` - Update role
- `DELETE /api/roles/:id` - Delete role
- `GET /api/roles` - List all roles

### Permission APIs

- `GET /api/permissions` - List all available permissions

## Default Roles

The system comes with the following default roles:

- `admin` - Full system access
- `editor` - Content management
- `viewer` - Read-only access
- `device_manager` - Device management

## Security Features

- Password hashing with bcrypt
- JWT signing with RS256
- Rate limiting on sensitive endpoints
- Refresh token rotation
- Token revocation
- Audit logging

## License

[MIT](LICENSE)
