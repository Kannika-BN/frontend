import Appointment from '../models/Appointment.js'
import Branch from '../models/Branch.js'
import Service from '../models/Service.js'
import Slot from '../models/Slot.js'
import Stylist from '../models/Stylist.js'
import nodemailer from 'nodemailer'

// ─────────────────────────────────────────────
// EMAIL HELPER
// ─────────────────────────────────────────────
const sendConfirmationEmail = async (to, name, appointmentDetails) => {
  try {
    const transporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: Number(process.env.EMAIL_PORT),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      },
      tls: { rejectUnauthorized: false }
    })

    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to,
      subject: '✅ Appointment Confirmation - Salon Booking',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background: #FFF9FB; border-radius: 12px;">
          <div style="background: linear-gradient(135deg, #F43F5E, #F59E0B); padding: 24px; border-radius: 12px 12px 0 0; text-align: center;">
            <h1 style="color: white; margin: 0; font-size: 24px;">✂️ Appointment Confirmed!</h1>
          </div>
          <div style="padding: 24px; background: white; border-radius: 0 0 12px 12px;">
            <p style="color: #1F2937; font-size: 16px;">Hello <strong>${name}</strong>,</p>
            <p style="color: #6B7280;">Your appointment has been booked successfully. Here are your details:</p>
            <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
              <tr style="background: #FFF9FB;">
                <td style="padding: 12px; border: 1px solid #F3F4F6; font-weight: bold; color: #1F2937;">📍 Branch</td>
                <td style="padding: 12px; border: 1px solid #F3F4F6; color: #4B5563;">${appointmentDetails.branch}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border: 1px solid #F3F4F6; font-weight: bold; color: #1F2937;">💆 Service</td>
                <td style="padding: 12px; border: 1px solid #F3F4F6; color: #4B5563;">${appointmentDetails.service}</td>
              </tr>
              <tr style="background: #FFF9FB;">
                <td style="padding: 12px; border: 1px solid #F3F4F6; font-weight: bold; color: #1F2937;">📅 Date</td>
                <td style="padding: 12px; border: 1px solid #F3F4F6; color: #4B5563;">${appointmentDetails.date}</td>
              </tr>
              <tr>
                <td style="padding: 12px; border: 1px solid #F3F4F6; font-weight: bold; color: #1F2937;">⏰ Time</td>
                <td style="padding: 12px; border: 1px solid #F3F4F6; color: #4B5563;">${appointmentDetails.time}</td>
              </tr>
              <tr style="background: #FFF9FB;">
                <td style="padding: 12px; border: 1px solid #F3F4F6; font-weight: bold; color: #1F2937;">💰 Total Price</td>
                <td style="padding: 12px; border: 1px solid #F3F4F6; color: #F43F5E; font-weight: bold;">₹${appointmentDetails.price}</td>
              </tr>
            </table>
            <div style="background: #FEF3C7; border-left: 4px solid #F59E0B; padding: 12px; border-radius: 4px; margin: 16px 0;">
              <p style="margin: 0; color: #92400E; font-size: 14px;">⚠️ Your appointment is currently <strong>pending</strong>. You will be notified once it is approved.</p>
            </div>
            <p style="color: #6B7280; font-size: 14px;">Thank you for choosing us! We look forward to seeing you.</p>
          </div>
        </div>
      `
    })
  } catch (emailError) {
    console.error('Email Send Error:', emailError.message)
    // Email failure should not block the API response
  }
}

// ─────────────────────────────────────────────
// PUBLIC / USER ROUTES
// ─────────────────────────────────────────────

// @desc    Get all active branches
// @route   GET /api/user/branches
// @access  User
export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find({ isActive: true })
      .populate('subAdminId', 'name email')
      .sort({ createdAt: -1 })
    res.status(200).json({ success: true, branches })
  } catch (error) {
    console.error('Get Branches Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get all active services
// @route   GET /api/user/services
// @access  User
export const getServices = async (req, res) => {
  try {
    const { category } = req.query
    const filter = { isActive: true }
    if (category) filter.category = category

    const services = await Service.find(filter).sort({ createdAt: -1 })
    res.status(200).json({ success: true, services })
  } catch (error) {
    console.error('Get Services Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get available slots for a branch on a specific date
// @route   GET /api/user/slots/:branchId/:date
// @access  User
export const getAvailableSlots = async (req, res) => {
  try {
    const { branchId, date } = req.params

    const slots = await Slot.find({
      branchId,
      date,
      isBooked: false
    }).sort({ time: 1 })

    res.status(200).json({ success: true, slots })
  } catch (error) {
    console.error('Get Slots Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Book an appointment
// @route   POST /api/user/appointment
// @access  User
export const bookAppointment = async (req, res) => {
  try {
    const { branchId, serviceId, slotId, stylistId, notes } = req.body

    if (!branchId || !serviceId || !slotId) {
      return res.status(400).json({ success: false, message: 'Branch, service, and slot are required.' })
    }

    // Verify branch exists
    const branch = await Branch.findById(branchId)
    if (!branch || !branch.isActive) {
      return res.status(404).json({ success: false, message: 'Branch not found or inactive.' })
    }

    // Verify service exists
    const service = await Service.findById(serviceId)
    if (!service || !service.isActive) {
      return res.status(404).json({ success: false, message: 'Service not found or inactive.' })
    }

    // Verify slot is available
    const slot = await Slot.findById(slotId)
    if (!slot) {
      return res.status(404).json({ success: false, message: 'Slot not found.' })
    }
    if (slot.isBooked) {
      return res.status(400).json({ success: false, message: 'This slot is already booked. Please choose another.' })
    }

    // Mark slot as booked
    slot.isBooked = true
    await slot.save()

    // Create appointment
    const appointment = await Appointment.create({
      userId: req.user._id,
      branchId,
      serviceId,
      stylistId: stylistId || null,
      slotId,
      date: slot.date,
      time: slot.time,
      totalPrice: service.price,
      notes: notes?.trim() || '',
      status: 'pending'
    })

    const populated = await Appointment.findById(appointment._id)
      .populate('branchId', 'name location')
      .populate('serviceId', 'name price')
      .populate('slotId', 'date time')

    // Send confirmation email asynchronously
    sendConfirmationEmail(req.user.email, req.user.name, {
      branch: branch.name,
      service: service.name,
      date: slot.date,
      time: slot.time,
      price: service.price
    })

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully! Confirmation email sent.',
      appointment: populated
    })
  } catch (error) {
    console.error('Book Appointment Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get logged-in user's appointments
// @route   GET /api/user/appointments
// @access  User
export const getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({ userId: req.user._id })
      .populate('branchId', 'name location address phone')
      .populate('serviceId', 'name price category duration image')
      .populate('stylistId', 'name specialization')
      .populate('slotId', 'date time')
      .sort({ createdAt: -1 })

    res.status(200).json({ success: true, appointments })
  } catch (error) {
    console.error('Get My Appointments Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Cancel an appointment
// @route   PUT /api/user/appointment/:id/cancel
// @access  User
export const cancelAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      userId: req.user._id
    })

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' })
    }

    if (['completed', 'cancelled'].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${appointment.status} appointment.`
      })
    }

    // Free up the slot
    await Slot.findByIdAndUpdate(appointment.slotId, { isBooked: false })

    appointment.status = 'cancelled'
    await appointment.save()

    res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment
    })
  } catch (error) {
    console.error('Cancel Appointment Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}
