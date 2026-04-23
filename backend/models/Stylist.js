import mongoose from 'mongoose'

const stylistSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Stylist name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters']
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'Branch is required']
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: [100, 'Specialization cannot exceed 100 characters']
    },
    image: {
      type: String,
      default: ''
    },
    imagePublicId: {
      type: String,
      default: ''
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
)

const Stylist = mongoose.model('Stylist', stylistSchema)
export default Stylist
