import User from '../models/User.js'
import Branch from '../models/Branch.js'
import Service from '../models/Service.js'
import Appointment from '../models/Appointment.js'
import Stylist from '../models/Stylist.js'
import cloudinary from '../config/cloudinary.js'
import bcrypt from 'bcryptjs'

// ─────────────────────────────────────────────
// DASHBOARD STATS
// ─────────────────────────────────────────────

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard-stats
// @access  Admin
export const getDashboardStats = async (req, res) => {
  try {
    const [totalBranches, totalUsers, totalAppointments, services, appointments] =
      await Promise.all([
        Branch.countDocuments({ isActive: true }),
        User.countDocuments({ role: 'user' }),
        Appointment.countDocuments(),
        Service.countDocuments({ isActive: true }),
        Appointment.find({ status: 'completed' }).populate('serviceId', 'price')
      ])

    const totalRevenue = appointments.reduce((sum, appt) => sum + (appt.totalPrice || 0), 0)

    const recentAppointments = await Appointment.find()
      .populate('userId', 'name email')
      .populate('branchId', 'name')
      .populate('serviceId', 'name price')
      .sort({ createdAt: -1 })
      .limit(5)

    res.status(200).json({
      success: true,
      stats: {
        totalBranches,
        totalUsers,
        totalAppointments,
        totalServices: services,
        totalRevenue
      },
      recentAppointments
    })
  } catch (error) {
    console.error('Dashboard Stats Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// SUB-ADMIN MANAGEMENT
// ─────────────────────────────────────────────

// @desc    Create a sub-admin
// @route   POST /api/admin/subadmin
// @access  Admin
export const createSubAdmin = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' })
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() })
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already in use.' })
    }

    const subAdmin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone || '',
      role: 'subadmin'
    })

    res.status(201).json({
      success: true,
      message: 'Sub-admin created successfully.',
      subAdmin: {
        id: subAdmin._id,
        name: subAdmin.name,
        email: subAdmin.email,
        phone: subAdmin.phone,
        role: subAdmin.role,
        status: subAdmin.status
      }
    })
  } catch (error) {
    console.error('Create SubAdmin Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get all sub-admins
// @route   GET /api/admin/subadmins
// @access  Admin
export const getSubAdmins = async (req, res) => {
  try {
    const subAdmins = await User.find({ role: 'subadmin' }).sort({ createdAt: -1 })
    res.status(200).json({ success: true, subAdmins })
  } catch (error) {
    console.error('Get SubAdmins Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Delete a sub-admin
// @route   DELETE /api/admin/subadmin/:id
// @access  Admin
export const deleteSubAdmin = async (req, res) => {
  try {
    const subAdmin = await User.findById(req.params.id)
    if (!subAdmin || subAdmin.role !== 'subadmin') {
      return res.status(404).json({ success: false, message: 'Sub-admin not found.' })
    }
    await subAdmin.deleteOne()
    res.status(200).json({ success: true, message: 'Sub-admin deleted successfully.' })
  } catch (error) {
    console.error('Delete SubAdmin Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// BRANCH MANAGEMENT
// ─────────────────────────────────────────────

// @desc    Create a branch
// @route   POST /api/admin/branch
// @access  Admin
export const createBranch = async (req, res) => {
  try {
    const { name, location, address, phone, subAdminId } = req.body
    let imageUrl = ''
    let imagePublicId = ''

    if (!name || !location || !address || !phone) {
      return res.status(400).json({ success: false, message: 'Name, location, address, and phone are required.' })
    }

    // Upload image to Cloudinary if provided
    if (req.body.image) {
      try {
        const result = await cloudinary.uploader.upload(req.body.image, {
          folder: 'salon/branches',
          transformation: [{ width: 800, height: 600, crop: 'fill' }]
        })
        imageUrl = result.secure_url
        imagePublicId = result.public_id
      } catch (uploadError) {
        console.error('Cloudinary Upload Error:', uploadError.message)
      }
    }

    const branch = await Branch.create({
      name: name.trim(),
      location: location.trim(),
      address: address.trim(),
      phone: phone.trim(),
      image: imageUrl,
      imagePublicId,
      subAdminId: subAdminId || null
    })

    const populated = await branch.populate('subAdminId', 'name email')

    res.status(201).json({
      success: true,
      message: 'Branch created successfully.',
      branch: populated
    })
  } catch (error) {
    console.error('Create Branch Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get all branches
// @route   GET /api/admin/branches
// @access  Admin
export const getBranches = async (req, res) => {
  try {
    const branches = await Branch.find().populate('subAdminId', 'name email').sort({ createdAt: -1 })
    res.status(200).json({ success: true, branches })
  } catch (error) {
    console.error('Get Branches Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Update a branch
// @route   PUT /api/admin/branch/:id
// @access  Admin
export const updateBranch = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id)
    if (!branch) {
      return res.status(404).json({ success: false, message: 'Branch not found.' })
    }

    const { name, location, address, phone, subAdminId, isActive } = req.body

    if (req.body.image && req.body.image !== branch.image) {
      // Delete old image from Cloudinary
      if (branch.imagePublicId) {
        await cloudinary.uploader.destroy(branch.imagePublicId).catch(() => {})
      }
      const result = await cloudinary.uploader.upload(req.body.image, {
        folder: 'salon/branches',
        transformation: [{ width: 800, height: 600, crop: 'fill' }]
      })
      branch.image = result.secure_url
      branch.imagePublicId = result.public_id
    }

    if (name !== undefined) branch.name = name.trim()
    if (location !== undefined) branch.location = location.trim()
    if (address !== undefined) branch.address = address.trim()
    if (phone !== undefined) branch.phone = phone.trim()
    if (subAdminId !== undefined) branch.subAdminId = subAdminId || null
    if (isActive !== undefined) branch.isActive = isActive

    await branch.save()
    const updated = await Branch.findById(branch._id).populate('subAdminId', 'name email')

    res.status(200).json({ success: true, message: 'Branch updated successfully.', branch: updated })
  } catch (error) {
    console.error('Update Branch Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Delete a branch
// @route   DELETE /api/admin/branch/:id
// @access  Admin
export const deleteBranch = async (req, res) => {
  try {
    const branch = await Branch.findById(req.params.id)
    if (!branch) {
      return res.status(404).json({ success: false, message: 'Branch not found.' })
    }

    if (branch.imagePublicId) {
      await cloudinary.uploader.destroy(branch.imagePublicId).catch(() => {})
    }

    await branch.deleteOne()
    res.status(200).json({ success: true, message: 'Branch deleted successfully.' })
  } catch (error) {
    console.error('Delete Branch Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// SERVICE MANAGEMENT
// ─────────────────────────────────────────────

// @desc    Create a service
// @route   POST /api/admin/service
// @access  Admin
export const createService = async (req, res) => {
  try {
    const { name, category, price, duration, description } = req.body
    let imageUrl = ''
    let imagePublicId = ''

    if (!name || !category || !price || !duration) {
      return res.status(400).json({ success: false, message: 'Name, category, price, and duration are required.' })
    }

    if (req.body.image) {
      try {
        const result = await cloudinary.uploader.upload(req.body.image, {
          folder: 'salon/services',
          transformation: [{ width: 600, height: 400, crop: 'fill' }]
        })
        imageUrl = result.secure_url
        imagePublicId = result.public_id
      } catch (uploadError) {
        console.error('Cloudinary Upload Error:', uploadError.message)
      }
    }

    const service = await Service.create({
      name: name.trim(),
      category,
      price: Number(price),
      duration: Number(duration),
      description: description?.trim() || '',
      image: imageUrl,
      imagePublicId
    })

    res.status(201).json({ success: true, message: 'Service created successfully.', service })
  } catch (error) {
    console.error('Create Service Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get all services
// @route   GET /api/admin/services
// @access  Admin
export const getServices = async (req, res) => {
  try {
    const services = await Service.find().sort({ createdAt: -1 })
    res.status(200).json({ success: true, services })
  } catch (error) {
    console.error('Get Services Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Update a service
// @route   PUT /api/admin/service/:id
// @access  Admin
export const updateService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' })
    }

    const { name, category, price, duration, description, isActive } = req.body

    if (req.body.image && req.body.image !== service.image) {
      if (service.imagePublicId) {
        await cloudinary.uploader.destroy(service.imagePublicId).catch(() => {})
      }
      const result = await cloudinary.uploader.upload(req.body.image, {
        folder: 'salon/services',
        transformation: [{ width: 600, height: 400, crop: 'fill' }]
      })
      service.image = result.secure_url
      service.imagePublicId = result.public_id
    }

    if (name !== undefined) service.name = name.trim()
    if (category !== undefined) service.category = category
    if (price !== undefined) service.price = Number(price)
    if (duration !== undefined) service.duration = Number(duration)
    if (description !== undefined) service.description = description.trim()
    if (isActive !== undefined) service.isActive = isActive

    await service.save()
    res.status(200).json({ success: true, message: 'Service updated successfully.', service })
  } catch (error) {
    console.error('Update Service Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Delete a service
// @route   DELETE /api/admin/service/:id
// @access  Admin
export const deleteService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id)
    if (!service) {
      return res.status(404).json({ success: false, message: 'Service not found.' })
    }

    if (service.imagePublicId) {
      await cloudinary.uploader.destroy(service.imagePublicId).catch(() => {})
    }

    await service.deleteOne()
    res.status(200).json({ success: true, message: 'Service deleted successfully.' })
  } catch (error) {
    console.error('Delete Service Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// APPOINTMENTS
// ─────────────────────────────────────────────

// @desc    Get all appointments
// @route   GET /api/admin/appointments
// @access  Admin
export const getAllAppointments = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query
    const filter = {}
    if (status) filter.status = status

    const appointments = await Appointment.find(filter)
      .populate('userId', 'name email phone')
      .populate('branchId', 'name location')
      .populate('serviceId', 'name price category')
      .populate('stylistId', 'name')
      .populate('slotId', 'date time')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))

    const total = await Appointment.countDocuments(filter)

    res.status(200).json({ success: true, appointments, total, page: Number(page) })
  } catch (error) {
    console.error('Get Appointments Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// ─────────────────────────────────────────────
// USER MANAGEMENT
// ─────────────────────────────────────────────

// @desc    Block or unblock a user
// @route   PUT /api/admin/user/:id/block
// @access  Admin
export const toggleBlockUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' })
    }

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Cannot block an admin account.' })
    }

    user.status = user.status === 'active' ? 'blocked' : 'active'
    await user.save()

    res.status(200).json({
      success: true,
      message: `User ${user.status === 'blocked' ? 'blocked' : 'unblocked'} successfully.`,
      status: user.status
    })
  } catch (error) {
    console.error('Toggle Block User Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}

// @desc    Get all users (role=user)
// @route   GET /api/admin/users
// @access  Admin
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).sort({ createdAt: -1 })
    res.status(200).json({ success: true, users })
  } catch (error) {
    console.error('Get Users Error:', error.message)
    res.status(500).json({ success: false, message: 'Server error.' })
  }
}
