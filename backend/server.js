import express from 'express'
// nodemon trigger
import dotenv from 'dotenv'
import cors from 'cors'
import connectDB from './config/db.js'
import authRoutes from './routes/authRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import subAdminRoutes from './routes/subAdminRoutes.js'
import userRoutes from './routes/userRoutes.js'
import seedDatabase from './utils/seeder.js'

dotenv.config()

// Connect to MongoDB
connectDB().then(() => {
  seedDatabase()
})

const app = express()

// CORS Configuration
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

// Request Logger
app.use((req, res, next) => {
  console.log(`[${req.method}] ${req.url} - Origin: ${req.headers.origin}`);
  next();
});

// Health Check Route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Salon Booking API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV
  })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/subadmin', subAdminRoutes)
app.use('/api/user', userRoutes)

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`
  })
})

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Global Error:', err.stack)
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    return res.status(400).json({ success: false, message: messages.join(', ') })
  }
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  })
})

const PORT = process.env.PORT || 5000

app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Server running in ${process.env.NODE_ENV} mode on port ${PORT}`)
})

export default app
