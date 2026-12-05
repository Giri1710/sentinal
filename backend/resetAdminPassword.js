
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function resetAdminPassword() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const newPassword = 'SentinelAdmin@2026';

    // Validate password length
    if (newPassword.length < 8) {
      throw new Error('Password must contain at least 8 characters');
    }

    // Generate password hash
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // Find and update existing Admin account
    const admin = await User.findOneAndUpdate(
      {
        email: 'admin@gmail.com',
        role: 'Admin'
      },
      {
        $set: {
          passwordHash: passwordHash
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!admin) {
      console.log('Admin account not found');
      return;
    }

    console.log('Admin password reset successful!');
    console.log('Email:', admin.email);
    console.log('Role:', admin.role);
    console.log('New password:', newPassword);

  } catch (error) {
    console.log('Password reset failed:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

resetAdminPassword();
