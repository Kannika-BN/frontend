import express from 'express'
import { verifyToken, isAdmin } from '../middleware/authMiddleware.js'
import {
  getDashboardStats,
  createSubAdmin,
  getSubAdmins,
  deleteSubAdmin,
  createBranch,
  getBranches,
  updateBranch,
  deleteBranch,
  createService,
  getServices,
  updateService,
  deleteService,
  getAllAppointments,
  toggleBlockUser,
  getAllUsers
} from '../controllers/adminController.js'

const router = express.Router()

// All admin routes are protected
router.use(verifyToken, isAdmin)

// Dashboard
router.get('/dashboard-stats', getDashboardStats)

// Sub-admin management
router.post('/subadmin', createSubAdmin)
router.get('/subadmins', getSubAdmins)
router.delete('/subadmin/:id', deleteSubAdmin)

// Branch management
router.post('/branch', createBranch)
router.get('/branches', getBranches)
router.put('/branch/:id', updateBranch)
router.delete('/branch/:id', deleteBranch)

// Service management
router.post('/service', createService)
router.get('/services', getServices)
router.put('/service/:id', updateService)
router.delete('/service/:id', deleteService)

// Appointments (view only)
router.get('/appointments', getAllAppointments)

// User management
router.get('/users', getAllUsers)
router.put('/user/:id/block', toggleBlockUser)

export default router
