import express from 'express'
import { verifyToken, isSubAdmin } from '../middleware/authMiddleware.js'
import {
  getDashboardStats,
  createSlot,
  getSlots,
  deleteSlot,
  getBranchAppointments,
  updateAppointmentStatus
} from '../controllers/subAdminController.js'

const router = express.Router()

// All subadmin routes are protected
router.use(verifyToken, isSubAdmin)

// Dashboard
router.get('/dashboard-stats', getDashboardStats)

// Slot management
router.post('/slot', createSlot)
router.get('/slots', getSlots)
router.delete('/slot/:id', deleteSlot)

// Appointment management
router.get('/appointments', getBranchAppointments)
router.put('/appointment/:id/status', updateAppointmentStatus)

export default router
