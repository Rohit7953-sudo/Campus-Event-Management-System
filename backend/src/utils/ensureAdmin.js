const User = require('../models/User');

async function ensureAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'rohit@gmail.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Rohit@12';

  let admin = await User.findOne({ email }).select('+password');
  if (!admin) {
    admin = await User.create({
      name: 'Rohit',
      email,
      password,
      role: 'admin',
    });
  } else {
    admin.role = 'admin';
    admin.password = password;
    await admin.save();
  }

  console.log(`Admin account ready: ${email}`);
  return admin;
}

module.exports = ensureAdmin;
