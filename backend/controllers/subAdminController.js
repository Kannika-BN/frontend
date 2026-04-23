import Appointment from '../models/Appointment.js'
import Slot from '../models/Slot.js'
import Stylist from '../models/Stylist.js'
import Branch from '../models/Branch.js'

// ─────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────

// @desc    Get subadmin dashboard statistics for their branch
// @route   GET /api/subadmin/dashboard-stats
// @access  SubAdmin
export const getDashboardStats = async (req, res) => {
  try {
    // Find the branch managed by this subadmin
    const branch = await Branch.findOne({ subAdminId: req.user._id })
    if (!branch) {
      return res.status(404).json({ success: false, message: 'No branch assigned to you.' })
    }

    const branchId = branch._id

    const [totalSlots, bookedSlots, pending, approved, completed, rejected] = await Promise.all([
      Slot.countDocuments({ branchId }),
      Slot.countDocuments({ branchId, isBooked: true }),
      Appointment.countDocuments({ branchId, status: 'pending' }),
      Appointment.countDocuments({ branchId, status: 'approved' }),
      Appointment.countDocuments({ branchId, status: 'completed' }),
      Appointment.countDocuments({ branchId, status: 'rejected' })
    ])

    const completedAppts = await Appointment.find({ branchId, status: 'completed' })
    const totalRevenue = completedAppts.reduce((sum, a) => sum + (a.totalPrice || 0), 0)

    const recentAppointments = await Appointment.find({ branchId })
      .populate('userId', 'name email phone')
      .populate('serviceId', 'name price')
      .sort({ createdAt: -1 })
      .limit(5)

    res.status(200).json({
      success: true,
      branch: { id: branch._id, name: branch.name, location: branch.location },
      stats: {
        totalSlots,
        bookedSlots,
        availableSlots: totalSlots - bookedSlots,
        pending,
        approved,
        completed,
        rejected,
        totalRevenue
      },
      recentAppointments
    })
  } catch (error) {
    console.error('SubAdmin Dashboard Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// SLOT MANAGEMENT
// ─────────────────────────────────────────────

// @desc    Create a time slot
// @route   POST /api/subadmin/slot
// @access  SubAdmin
export const createSlot = async (req, res) => {
  try {
    const branch = await Branch.findOne({ subAdminId: req.user._id })
    if (!branch) {
      return res.status(404).json({ success: false, message: 'No branch assigned to you.' })
    }

    const { date, time } = req.body
    if (!date || !time) {
      return res.status(400).json({ success: false, message: 'Date and time are required.' })
    }

    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    const timeRegex = /^\d{2}:\d{2}$/
    if (!dateRegex.test(date) || !timeRegex.test(time)) {
      return res.status(400).json({ success: false, message: 'Date must be YYYY-MM-DD and time must be HH:MM.' })
    }

    // Check if slot already exists
    const existing = await Slot.findOne({ branchId: branch._id, date, time })
    if (existing) {
      return res.status(400).json({ success: false, message: 'Slot already exists for this date and time.' })
    }

    const slot = await Slot.create({ branchId: branch._id, date, time })
    res.status(201).json({ success: true, message: 'Slot created successfully.', slot })
  } catch (error) {
    console.error('Create Slot Error:', error.message)
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Slot already exists.' })
    }
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get all slots for the subadmin's branch
// @route   GET /api/subadmin/slots
// @access  SubAdmin
export const getSlots = async (req, res) => {
  try {
    const branch = await Branch.findOne({ subAdminId: req.user._id })
    if (!branch) {
      return res.status(404).json({ success: false, message: 'No branch assigned to you.' })
    }

    const { date } = req.query
    const filter = { branchId: branch._id }
    if (date) filter.date = date

    const slots = await Slot.find(filter).sort({ date: 1, time: 1 })
    res.status(200).json({ success: true, slots })
  } catch (error) {
    console.error('Get Slots Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Delete a slot
// @route   DELETE /api/subadmin/slot/:id
// @access  SubAdmin
export const deleteSlot = async (req, res) => {
  try {
    const branch = await Branch.findOne({ subAdminId: req.user._id })
    if (!branch) {
      return res.status(404).json({ success: false, message: 'No branch assigned to you.' })
    }

    const slot = await Slot.findOne({ _id: req.params.id, branchId: branch._id })
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Slot not found.' })
    }

    if (slot.isBooked) {
      return res.status(400).json({ success: false, message: 'Cannot delete a booked slot.' })
    }

    await slot.deleteOne()
    res.status(200).json({ success: true, message: 'Slot deleted successfully.' })
  } catch (error) {
    console.error('Delete Slot Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// APPOINTMENT MANAGEMENT
// ─────────────────────────────────────────────

// @desc    Get all appointments for the subadmin's branch
// @route   GET /api/subadmin/appointments
// @access  SubAdmin
export const getBranchAppointments = async (req, res) => {
  try {
    const branch = await Branch.findOne({ subAdminId: req.user._id })
    if (!branch) {
      return res.status(404).json({ success: false, message: 'No branch assigned to you.' })
    }

    const { status } = req.query
    const filter = { branchId: branch._id }
    if (status) filter.status = status

    const appointments = await Appointment.find(filter)
      .populate('userId', 'name email phone')
      .populate('serviceId', 'name price category duration')
      .populate('stylistId', 'name')
      .populate('slotId', 'date time')
      .sort({ createdAt: -1 })

    res.status(200).json({ success: true, appointments, branchName: branch.name })
  } catch (error) {
    console.error('Get Branch Appointments Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Update appointment status
// @route   PUT /api/subadmin/appointment/:id/status
// @access  SubAdmin
export const updateAppointmentStatus = async (req, res) => {
  try {
    const branch = await Branch.findOne({ subAdminId: req.user._id })
    if (!branch) {
      return res.status(404).json({ success: false, message: 'No branch assigned to you.' })
    }

    const { status } = req.body
    const allowedStatuses = ['approved', 'rejected', 'completed']
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Allowed: approved, rejected, completed.' })
    }

    const appointment = await Appointment.findOne({
      _id: req.params.id,
      branchId: branch._id
    })

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' })
    }

    // Prevent updating cancelled appointments
    if (appointment.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Cannot update a cancelled appointment.' })
    }

    appointment.status = status

    // Free up slot if rejected or completed
    if (status === 'rejected') {
      await Slot.findByIdAndUpdate(appointment.slotId, { isBooked: false })
    }

    await appointment.save()

    res.status(200).json({
      success: true,
      message: `Appointment ${status} successfully.`,
      appointment
    })
  } catch (error) {
    console.error('Update Appointment Status Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}
