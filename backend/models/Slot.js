import mongoose from 'mongoose'

const slotSchema = new mongoose.Schema(
  {
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required']
    },
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format']
    },
    time: {
      type: String,
      required: [true, 'Time is required'],
      match: [/^\d{2}:\d{2}$/, 'Time must be in HH:MM format']
    },
    isBooked: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
)

// Compound index to prevent duplicate slots
slotSchema.index({ branchId: 1, date: 1, time: 1 }, { unique: true })

const Slot = mongoose.model('Slot', slotSchema)
export default Slot
