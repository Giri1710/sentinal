
require('dotenv').config();

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function resetPassword() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const passwordHash = await bcrypt.hash('Engineer@123', 12);

    const user = await User.findOneAndUpdate(
      { email: 'engineer2@gmail.com' },
      { passwordHash },
      { new: true }
    );

    if (!user) {
      console.log('Engineer account not found');
    } else {
      console.log('Engineer password reset successful');
      console.log('Email: engineer2@gmail.com');
    }
  } catch (error) {
    console.log(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

resetPassword();
