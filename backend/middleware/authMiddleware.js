import jwt from 'jsonwebtoken'
import User from '../models/User.js'

// Verify JWT Token
export const verifyToken = async (req, res, next) => {
  try {
    let token

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer')
    ) {
      token = req.headers.authorization.split(' ')[1]
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id).select('-password')

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User not found. Token invalid.'
      })
    }

    if (user.status === 'blocked') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked. Contact admin.'
      })
    }

    req.user = user
    next()
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please login again.' })
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' })
  }
}

// Admin Only
export const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next()
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied. Admins only.'
  })
}

// SubAdmin Only
export const isSubAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'subadmin') {
    return next()
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied. Sub-Admins only.'
  })
}

// Regular User Only
export const isUser = (req, res, next) => {
  if (req.user && req.user.role === 'user') {
    return next()
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied. Users only.'
  })
}
