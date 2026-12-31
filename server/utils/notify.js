const Notification = require('../models/Notification');
const nodemailer = require('nodemailer');

let mailTransporter = null;

function getTransporter() {
  if (mailTransporter) return mailTransporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    mailTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  return mailTransporter;
}

/**
 * Creates an in-app notification and optionally sends an email if SMTP is configured.
 */
async function createNotification({ userId, type = 'system', title, message, link = '', emailTo = '' }) {
  try {
    const doc = await Notification.create({ userId, type, title, message, link });
    const transporter = getTransporter();
    if (transporter && emailTo) {
      transporter
        .sendMail({
          from: process.env.SMTP_FROM || 'SmartPark <noreply@smartpark.local>',
          to: emailTo,
          subject: `SmartPark: ${title}`,
          text: `${title}\n\n${message}\n\nOpen SmartPark to view details.`,
        })
        .catch((err) => console.warn('[Email] Notification email skipped:', err.message));
    }
    return doc;
  } catch (err) {
    console.error('[Notify] Failed to create notification:', err.message);
    return null;
  }
}

module.exports = { createNotification };
