import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254
  },
  passwordHash: {
    type: String,
    required: true,
    select: false
  },
  role: {
    type: String,
    enum: ['Admin', 'Engineer'],
    default: 'Engineer',
    required: true
  },
  active: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

export const User =
  mongoose.models.User || mongoose.model('User', userSchema);
