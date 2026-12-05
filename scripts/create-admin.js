import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import readline from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { User } from '../src/models/User.js';

dotenv.config();

const rl = readline.createInterface({ input: stdin, output: stdout });

try {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing from .env');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const existingAdmin = await User.findOne({ role: 'Admin' });

  if (existingAdmin) {
    console.log('An Admin account already exists. No account was created.');
    process.exitCode = 0;
  } else {
    const name = (await rl.question('Admin name: ')).trim();
    const email = (await rl.question('Admin email: ')).trim().toLowerCase();
    const password = await rl.question('Choose Admin password (min 12 chars): ');

    if (!name || name.length > 80 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        password.length < 12 || password.length > 128) {
      throw new Error('Invalid name, email or password length.');
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      throw new Error('This email already belongs to an account.');
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await User.create({
      name,
      email,
      passwordHash,
      role: 'Admin'
    });

    console.log('Initial Admin account created successfully.');
    console.log('Keep your password private.');
  }
} catch (error) {
  console.error('Admin setup failed:', error.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect().catch(() => {});
}
