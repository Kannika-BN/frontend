import express from 'express'
import { verifyToken, isUser } from '../middleware/authMiddleware.js'
import {
  getBranches,
  getServices,
  getAvailableSlots,
  bookAppointment,
  getMyAppointments,
  cancelAppointment
} from '../controllers/userController.js'

const router = express.Router()

// All user routes are protected
router.use(verifyToken, isUser)

// Browse
router.get('/branches', getBranches)
router.get('/services', getServices)
router.get('/slots/:branchId/:date', getAvailableSlots)

// Appointments
router.post('/appointment', bookAppointment)
router.get('/appointments', getMyAppointments)
router.put('/appointment/:id/cancel', cancelAppointment)

export default router
