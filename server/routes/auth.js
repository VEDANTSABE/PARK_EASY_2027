const express = require('express');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const IndividualOwner = require('../models/IndividualOwner');
const CommercialBusiness = require('../models/CommercialBusiness');
const PlatformConfig = require('../models/PlatformConfig');
const { signToken, authenticate } = require('../middleware/auth');
const { uploadVerificationDoc } = require('../middleware/upload');
const { createNotification } = require('../utils/notify');

const router = express.Router();

/**
 * POST /api/auth/register
 * Supports role: customer | individual_owner | commercial_owner
 * Accepts multipart/form-data (with optional verificationDoc file) or JSON.
 */
router.post('/register', uploadVerificationDoc.single('verificationDoc'), async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobile,
      password,
      role = 'customer',
      // Customer optional fields
      defaultVehicleType,
      vehicleNumber,
      // Individual owner fields
      propertyAddress,
      idDocumentType,
      // Commercial business fields
      businessName,
      businessType,
      registrationNumber,
      contactPerson,
      contactPhone,
      contactEmail,
      headquartersAddress,
    } = req.body;

    if (!fullName || !email || !mobile || !password) {
      return res.status(400).json({ error: 'Full name, email, mobile number, and password are required.' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }
    if (!['customer', 'individual_owner', 'commercial_owner'].includes(role)) {
      return res.status(400).json({ error: 'Invalid account type selected.' });
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    if (role === 'individual_owner' && !propertyAddress) {
      return res.status(400).json({ error: 'Property address is required for individual parking owners.' });
    }
    if (role === 'commercial_owner' && (!businessName || !headquartersAddress)) {
      return res.status(400).json({ error: 'Business name and address are required for commercial parking operators.' });
    }

    const config = (await PlatformConfig.findOne({ key: 'global' })) || { autoApproveOwners: false };
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: String(email).toLowerCase().trim(),
      mobile: String(mobile).trim(),
      passwordHash,
      role,
      vehicleInfo: {
        defaultVehicleType: defaultVehicleType === 'bike' ? 'bike' : 'car',
        vehicleNumber: vehicleNumber ? String(vehicleNumber).trim().toUpperCase() : '',
      },
    });

    let profile = null;
    const docUrl = req.file ? `/uploads/documents/${req.file.filename}` : '';
    const docName = req.file ? req.file.originalname : '';

    if (role === 'individual_owner') {
      profile = await IndividualOwner.create({
        userId: user._id,
        propertyAddress: String(propertyAddress).trim(),
        idDocumentType: idDocumentType || 'Aadhaar Card',
        idDocumentUrl: docUrl,
        idDocumentOriginalName: docName,
        approvalStatus: config.autoApproveOwners ? 'approved' : 'pending',
      });
    } else if (role === 'commercial_owner') {
      profile = await CommercialBusiness.create({
        userId: user._id,
        businessName: String(businessName).trim(),
        businessType: businessType || 'Commercial Parking Lot',
        registrationNumber: registrationNumber ? String(registrationNumber).trim() : '',
        contactPerson: contactPerson || fullName,
        contactPhone: contactPhone || mobile,
        contactEmail: contactEmail || email,
        headquartersAddress: String(headquartersAddress).trim(),
        verificationDocUrl: docUrl,
        approvalStatus: config.autoApproveOwners ? 'approved' : 'pending',
      });
    }

    await createNotification({
      userId: user._id,
      type: 'registration',
      title: 'Welcome to SmartPark!',
      message:
        role === 'customer'
          ? 'Your customer account is active. Start finding verified parking near you.'
          : 'Your account has been created and submitted for verification. You can prepare your parking listings now.',
      link:
        role === 'customer'
          ? '/find-parking'
          : role === 'individual_owner'
          ? '/dashboard/individual-owner'
          : '/dashboard/commercial-owner',
      emailTo: user.email,
    });

    const token = signToken(user);
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: user.toSafeJSON(),
      profile,
    });
  } catch (err) {
    console.error('[Auth Register]', err);
    res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

/**
 * POST /api/auth/login
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        error: `This account has been suspended${user.suspensionReason ? ': ' + user.suspensionReason : '.'}`,
      });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    user.lastLoginAt = new Date();
    await user.save();

    let profile = null;
    if (user.role === 'individual_owner') {
      profile = await IndividualOwner.findOne({ userId: user._id });
    } else if (user.role === 'commercial_owner') {
      profile = await CommercialBusiness.findOne({ userId: user._id });
    }

    const token = signToken(user);
    res.json({
      message: 'Login successful.',
      token,
      user: user.toSafeJSON(),
      profile,
    });
  } catch (err) {
    console.error('[Auth Login]', err);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    let profile = null;
    if (req.user.role === 'individual_owner') {
      profile = await IndividualOwner.findOne({ userId: req.user._id });
    } else if (req.user.role === 'commercial_owner') {
      profile = await CommercialBusiness.findOne({ userId: req.user._id });
    }
    res.json({ user: req.user.toSafeJSON(), profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile.' });
  }
});

/**
 * PUT /api/auth/profile
 */
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { fullName, mobile, defaultVehicleType, vehicleNumber, payoutDetails, propertyAddress, businessName } = req.body;

    if (fullName) req.user.fullName = String(fullName).trim();
    if (mobile) req.user.mobile = String(mobile).trim();
    if (defaultVehicleType || vehicleNumber !== undefined) {
      req.user.vehicleInfo = {
        defaultVehicleType: defaultVehicleType === 'bike' ? 'bike' : req.user.vehicleInfo?.defaultVehicleType || 'car',
        vehicleNumber:
          vehicleNumber !== undefined
            ? String(vehicleNumber).trim().toUpperCase()
            : req.user.vehicleInfo?.vehicleNumber || '',
      };
    }
    await req.user.save();

    let profile = null;
    if (req.user.role === 'individual_owner') {
      const updates = {};
      if (propertyAddress) updates.propertyAddress = String(propertyAddress).trim();
      if (payoutDetails) updates.payoutDetails = payoutDetails;
      profile = await IndividualOwner.findOneAndUpdate({ userId: req.user._id }, updates, { new: true });
    } else if (req.user.role === 'commercial_owner') {
      const updates = {};
      if (businessName) updates.businessName = String(businessName).trim();
      if (payoutDetails) updates.payoutDetails = payoutDetails;
      profile = await CommercialBusiness.findOneAndUpdate({ userId: req.user._id }, updates, { new: true });
    }

    res.json({ message: 'Profile updated successfully.', user: req.user.toSafeJSON(), profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

/**
 * POST /api/auth/favorites/:listingId
 */
router.post('/favorites/:listingId', authenticate, async (req, res) => {
  try {
    const { listingId } = req.params;
    const idx = req.user.favorites.findIndex((id) => id.toString() === listingId);
    let saved = false;
    if (idx === -1) {
      req.user.favorites.push(listingId);
      saved = true;
    } else {
      req.user.favorites.splice(idx, 1);
      saved = false;
    }
    await req.user.save();
    res.json({ saved, favorites: req.user.favorites });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update favorites.' });
  }
});

module.exports = router;
