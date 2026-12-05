require('dotenv').config();

const mongoose = require('mongoose');
const User = require('./models/User');

async function checkAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const admin = await User.findOne(
      { email: 'admin@gmail.com' }
    ).select('name email role');

    console.log('Admin details:', admin);

  } catch (error) {
    console.log(error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkAdmin();