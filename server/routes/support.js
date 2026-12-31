const express = require('express');
const Complaint = require('../models/Complaint');
const User = require('../models/User');
const { optionalAuth, authenticate } = require('../middleware/auth');
const { createNotification } = require('../utils/notify');

const router = express.Router();

/**
 * POST /api/support
 * Public contact form, feedback, or logged-in complaint/report.
 */
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { contactName, contactEmail, subject, message, targetType = 'support', targetId = '' } = req.body;
    const name = contactName || req.user?.fullName;
    const email = contactEmail || req.user?.email;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ error: 'Name, email, subject, and message are required.' });
    }

    const complaint = await Complaint.create({
      reporterId: req.user?._id || null,
      targetType,
      targetId: String(targetId || ''),
      contactName: String(name).trim(),
      contactEmail: String(email).trim(),
      subject: String(subject).trim(),
      message: String(message).trim(),
      status: 'open',
    });

    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const adm of admins) {
      await createNotification({
        userId: adm._id,
        type: 'system',
        title: `New Support / Report: ${complaint.subject}`,
        message: `Submitted by ${complaint.contactName} (${complaint.targetType}).`,
        link: '/dashboard/admin',
      });
    }

    res.status(201).json({
      message: 'Your message has been submitted to SmartPark Support. We will respond shortly.',
      ticket: complaint,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to submit support message.' });
  }
});

router.get('/my', authenticate, async (req, res) => {
  try {
    const tickets = await Complaint.find({ reporterId: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ tickets });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load your support tickets.' });
  }
});

module.exports = router;
