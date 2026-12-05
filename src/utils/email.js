import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export async function sendApprovalEmail(
  to,
  { incidentId, action, target, otp }
) {
  if (!env.EMAIL_USER || !env.EMAIL_PASS) {
    console.warn(
      '[email] Credentials missing. Approval email was not sent.'
    );

    return false;
  }

  if (!to) {
    throw new Error('Approver email address is required');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASS
    }
  });

  await transporter.sendMail({
    from: env.EMAIL_USER,
    to,
    subject: `SENTINEL X approval required — ${incidentId}`,
    text: [
      'SENTINEL X Recovery Approval',
      '',
      `Incident: ${incidentId}`,
      `Action: ${action}`,
      `Target: ${target}`,
      '',
      `Your one-time approval code is: ${otp}`,
      '',
      'This code expires in 5 minutes.',
      'Do not share this code with anyone.'
    ].join('\n')
  });

  return true;
}