// controllers/tournamentController.js
import Tournament from '../models/Tournament.js';
import User from '../models/User.js';
import fs from 'fs'; // For saving uploaded files
import path from 'path'; // For file paths

// @desc    Create new tournament
// @route   POST /api/tournaments
// @access  Private (Admin only)
export const createTournament = async (req, res, next) => {
  try {
    const {
      name,
      date,
      time,
      location,
      description,
      category,
      registrationDeadline,
      maxParticipants,
      entryFee,
      prizes,
      registrationFormFields // Dynamic form fields
    } = req.body;

    // Get user ID from the decoded token
    const userId = req.user.id;

    const tournament = await Tournament.create({
      name,
      date,
      time,
      location,
      description,
      category,
      registrationDeadline,
      maxParticipants,
      currentParticipants: 0,
      entryFee,
      prizes,
      registrationFormFields: registrationFormFields || [],
      createdBy: userId
    });

    res.status(201).json({
      success: true,
      data: tournament,
      message: 'Tournament created successfully'
    });
  } catch (error) {
    console.error('Create tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create tournament'
    });
  }
};

// @desc    Get all tournaments
// @route   GET /api/tournaments
// @access  Public
export const getAllTournaments = async (req, res, next) => {
  try {
    const { status, category, upcoming } = req.query;
    
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (category) {
      query.category = category;
    }
    
    // Filter for upcoming tournaments
    if (upcoming === 'true') {
      query.date = { $gte: new Date() };
      query.status = 'upcoming';
    }

    const tournaments = await Tournament.find(query)
      .sort({ date: 1 })
      .populate('createdBy', 'username role');

    res.status(200).json({
      success: true,
      count: tournaments.length,
      data: tournaments
    });
  } catch (error) {
    console.error('Get tournaments error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch tournaments'
    });
  }
};

// @desc    Get single tournament
// @route   GET /api/tournaments/:id
// @access  Public
export const getTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('createdBy', 'username role')
      .populate('registeredPlayers.userId', 'username');

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    res.status(200).json({
      success: true,
      data: tournament
    });
  } catch (error) {
    console.error('Get tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch tournament'
    });
  }
};

// @desc    Update tournament
// @route   PUT /api/tournaments/:id
// @access  Private (Admin only)
export const updateTournament = async (req, res, next) => {
  try {
    let tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    tournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      data: tournament,
      message: 'Tournament updated successfully'
    });
  } catch (error) {
    console.error('Update tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update tournament'
    });
  }
};

// @desc    Delete tournament
// @route   DELETE /api/tournaments/:id
// @access  Private (Admin only)
export const deleteTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    await tournament.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
      message: 'Tournament deleted successfully'
    });
  } catch (error) {
    console.error('Delete tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete tournament'
    });
  }
};

// @desc    Register for tournament (GUEST + DYNAMIC FORM + FILE UPLOAD + QR PAYMENT)
// @route   POST /api/tournaments/:id/register
// @access  Public
export const registerForTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Check if registration deadline has passed
    if (new Date() > new Date(tournament.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    // Check if tournament is full
    if (tournament.currentParticipants >= tournament.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Tournament is full'
      });
    }

    // Extract data from body (dynamic fields + paymentScreenshot)
    const playerDetails = { ...req.body };
    const paymentScreenshot = playerDetails.paymentScreenshot;
    delete playerDetails.paymentScreenshot; // Remove to process separately

    // Validate and process dynamic form fields
    const formData = new Map();
    const uploadedFiles = new Map();

    for (const field of tournament.registrationFormFields) {
      const value = playerDetails[field.fieldName];

      // Validate required fields
      if (field.isRequired && (value === undefined || value === '' || value === null)) {
        return res.status(400).json({
          success: false,
          message: `Missing required field: ${field.fieldLabel}`
        });
      }

      // Handle file fields (base64)
      if (field.fieldType === 'file' && value) {
        const matches = value.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
        if (!matches || matches.length !== 3) {
          return res.status(400).json({
            success: false,
            message: `Invalid base64 format for: ${field.fieldLabel}`
          });
        }

        const type = matches[1];
        const data = matches[2];
        const ext = type.split('/')[1] || 'png';
        const buffer = Buffer.from(data, 'base64');

        const filename = `${field.fieldName}_${Date.now()}.${ext}`;
        const filePath = `/uploads/${filename}`;
        const absolutePath = path.join(process.cwd(), 'uploads', filename);

        // Save file
        fs.writeFileSync(absolutePath, buffer);
        uploadedFiles.set(field.fieldName, filePath);
      } 
      // Handle non-file fields
      else if (field.fieldType !== 'file' && value !== undefined) {
        formData.set(field.fieldName, value);
      }
    }

    // Handle payment screenshot for paid tournaments
    const entryFee = tournament.entryFee.toString().toLowerCase().trim();
    const isPaid = !(entryFee === 'free' || entryFee === '0' || entryFee.includes('free'));

    if (isPaid) {
      if (!paymentScreenshot) {
        return res.status(400).json({
          success: false,
          message: 'Payment screenshot is required for paid tournaments'
        });
      }

      // Validate and save payment screenshot
      const matches = paymentScreenshot.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        return res.status(400).json({
          success: false,
          message: 'Invalid payment screenshot format. Please upload a valid image.'
        });
      }

      const ext = matches[1]; // e.g., png, jpg
      const data = matches[2];
      const buffer = Buffer.from(data, 'base64');

      const filename = `payment_${Date.now()}.${ext}`;
      const filePath = `/uploads/${filename}`;
      const absolutePath = path.join(process.cwd(), 'uploads', filename);

      fs.writeFileSync(absolutePath, buffer);
      uploadedFiles.set('paymentScreenshot', filePath);
    }

    // Determine identifier for duplicate check
    const playerEmail = formData.get('email') || formData.get('contactNo') || formData.get('aadharNo');

    if (!playerEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email or Contact Number is required for registration'
      });
    }

    // Check if already registered
    const alreadyRegistered = tournament.registeredPlayers.some(player => {
      const existingEmail = player.email || player.formData?.get('email') || player.formData?.get('contactNo');
      return existingEmail === playerEmail;
    });

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this tournament'
      });
    }

    // Add player to registered list (guest)
    tournament.registeredPlayers.push({
      userId: null,
      name: formData.get('name') || 'Guest Player',
      email: playerEmail,
      registeredAt: new Date(),
      formData,
      uploadedFiles
    });

    tournament.currentParticipants += 1;
    await tournament.save();

    res.status(200).json({
      success: true,
      data: tournament,
      message: 'Successfully registered! Your details have been submitted for verification.'
    });
  } catch (error) {
    console.error('Register tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to register for tournament'
    });
  }
};

// @desc    Unregister from tournament
// @route   DELETE /api/tournaments/:id/register
// @access  Private
export const unregisterFromTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Get user ID from token
    const userId = req.user.id;

    // Check if user is registered
    const playerIndex = tournament.registeredPlayers.findIndex(
      player => player.userId && player.userId.toString() === userId.toString()
    );

    if (playerIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You are not registered for this tournament'
      });
    }

    // Remove user from registered players
    tournament.registeredPlayers.splice(playerIndex, 1);
    tournament.currentParticipants -= 1;
    await tournament.save();

    res.status(200).json({
      success: true,
      data: tournament,
      message: 'Successfully unregistered from tournament'
    });
  } catch (error) {
    console.error('Unregister tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to unregister from tournament'
    });
  }
};