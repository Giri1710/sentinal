const nodemailer = require('nodemailer');

async function sendApprovalEmail(to, { incidentId, action, target, otp }) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.warn('Email credentials missing; approval OTP is not emailed.');
    return false;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to,
    subject: `SENTINEL X approval required — ${incidentId}`,
    text: `Approval required for ${action} on ${target}. Your one-time code is ${otp}. It expires in 5 minutes.`
  });
  return true;
}

module.exports = { sendApprovalEmail };
