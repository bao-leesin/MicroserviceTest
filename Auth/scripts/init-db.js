import { MongoClient } from 'mongodb';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/auth-service';

// Default roles
const defaultRoles = [
  {
    name: 'admin',
    description: 'Administrator with full access',
    permissions: [
      'create:users', 'read:users', 'update:users', 'delete:users',
      'create:roles', 'read:roles', 'update:roles', 'delete:roles', 'assign:roles',
      'create:content', 'read:content', 'update:content', 'delete:content', 'publish:content',
      'create:devices', 'read:devices', 'update:devices', 'delete:devices', 'manage:devices',
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'editor',
    description: 'Content manager',
    permissions: [
      'read:users',
      'create:content', 'read:content', 'update:content', 'delete:content', 'publish:content',
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'viewer',
    description: 'Read-only access',
    permissions: [
      'read:content',
      'read:devices',
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    name: 'device_manager',
    description: 'Manages devices',
    permissions: [
      'create:devices', 'read:devices', 'update:devices', 'delete:devices', 'manage:devices',
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

// Default admin user
const createDefaultAdmin = async (db, adminRoleId) => {
  // Check if admin user already exists
  const existingAdmin = await db.collection('users').findOne({ username: 'admin' });
  
  if (existingAdmin) {
    console.log('Admin user already exists, skipping...');
    return;
  }
  
  // Hash password
  const passwordHash = await bcrypt.hash('Admin123!', 10);
  
  // Create admin user
  const admin = {
    username: 'admin',
    passwordHash,
    email: 'admin@example.com',
    status: 'active',
    roles: [adminRoleId],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  await db.collection('users').insertOne(admin);
  console.log('Default admin user created');
};

const initializeDatabase = async () => {
  let client;
  
  try {
    // Connect to MongoDB
    client = new MongoClient(MONGODB_URI);
    await client.connect();
    console.log('Connected to MongoDB');
    
    const db = client.db();
    
    // Initialize roles
    const roleIds = {};
    
    for (const role of defaultRoles) {
      // Check if role already exists
      const existingRole = await db.collection('roles').findOne({ name: role.name });
      
      if (existingRole) {
        console.log(`Role '${role.name}' already exists, skipping...`);
        roleIds[role.name] = existingRole._id;
        continue;
      }
      
      // Create role
      const result = await db.collection('roles').insertOne(role);
      roleIds[role.name] = result.insertedId;
      console.log(`Created role: ${role.name}`);
    }
    
    // Create admin user
    await createDefaultAdmin(db, roleIds['admin']);
    
    console.log('Database initialization complete');
  } catch (error) {
    console.error('Error initializing database:', error);
  } finally {
    if (client) {
      await client.close();
    }
  }
};

// Run the initialization
initializeDatabase();
