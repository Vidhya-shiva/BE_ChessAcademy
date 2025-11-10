import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ MongoDB Connected');

    // Check if admin exists
    const adminExists = await User.findOne({ username: 'admin' });
    
    if (adminExists) {
      console.log('⚠️  Admin already exists!');
      console.log('Username: admin');
      console.log('If you forgot the password, delete the user and run this again.');
      process.exit();
    }

    // Create admin
    const admin = await User.create({
      username: 'admin',
      password: 'password123',
      role: 'admin'
    });

    console.log('✅ Admin created successfully!');
    console.log('═══════════════════════════════');
    console.log('Username: admin');
    console.log('Password: password123');
    console.log('Role: admin');
    console.log('═══════════════════════════════');
    console.log('You can now login at: http://localhost:5173/admin/login');
    
    process.exit();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

createAdmin();