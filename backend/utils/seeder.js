import Branch from '../models/Branch.js'
import Service from '../models/Service.js'
import Slot from '../models/Slot.js'

const seedDatabase = async () => {
  try {
    const branchCount = await Branch.countDocuments()
    const serviceCount = await Service.countDocuments()

    if (branchCount === 0) {
      console.log('🌱 Seeding default Branches...')
      await Branch.insertMany([
        {
          name: 'Downtown Luxury Salon',
          location: 'Metro City',
          address: '123 Main St, Metro City',
          phone: '1234567890',
          image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=500&q=80',
          imagePublicId: 'dummy1'
        },
        {
          name: 'Westside Style Studio',
          location: 'Suburbia',
          address: '456 West Avenue, Suburbia',
          phone: '0987654321',
          image: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=500&q=80',
          imagePublicId: 'dummy2'
        },
        {
          name: 'Uptown Beauty Hub',
          location: 'Heights',
          address: '789 High Street, Heights',
          phone: '1122334455',
          image: 'https://images.unsplash.com/photo-1516975080661-46bd8e146200?w=500&q=80',
          imagePublicId: 'dummy3'
        }
      ])
      console.log('✅ Default Branches added.')
    }

    if (serviceCount === 0) {
      console.log('🌱 Seeding default Services...')
      await Service.insertMany([
        {
          name: 'Premium Haircut & Styling',
          description: 'A complete makeover including wash, cut, and premium styling with top tier products.',
          duration: 60,
          price: 45,
          category: 'Hair',
          image: 'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=500&q=80',
          imagePublicId: 'dummy_s1'
        },
        {
          name: 'Classic Manicure & Pedicure',
          description: 'Relaxing hand and foot care treatment with high-end nail polish application.',
          duration: 45,
          price: 35,
          category: 'Nails',
          image: 'https://images.unsplash.com/photo-1522337360788-8b13fee7a3af?w=500&q=80',
          imagePublicId: 'dummy_s2'
        },
        {
          name: 'Rejuvenating Facial',
          description: 'Deep cleansing and hydrating facial mask using natural organic products.',
          duration: 30,
          price: 60,
          category: 'Skin',
          image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=500&q=80',
          imagePublicId: 'dummy_s3'
        },
        {
          name: 'Deep Tissue Massage',
          description: 'Full body deep tissue massage to relieve muscle tension and stress.',
          duration: 90,
          price: 120,
          category: 'Spa',
          image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=500&q=80',
          imagePublicId: 'dummy_s4'
        }
      ])
      console.log('✅ Default Services added.')
    }

    const slotCount = await Slot.countDocuments()
    if (slotCount === 0) {
      // Fetch the newly created branches
      const branches = await Branch.find()
      if (branches.length > 0) {
        console.log('🌱 Seeding default Slots...')
        const today = new Date().toISOString().split('T')[0]
        const tomorrowDate = new Date()
        tomorrowDate.setDate(tomorrowDate.getDate() + 1)
        const tomorrow = tomorrowDate.toISOString().split('T')[0]

        const times = ['10:00', '11:00', '13:00', '15:00', '17:00']
        const slotDocs = []

        for (const branch of branches) {
          for (const time of times) {
            slotDocs.push({ branchId: branch._id, date: today, time, isBooked: false })
            slotDocs.push({ branchId: branch._id, date: tomorrow, time, isBooked: false })
          }
        }
        await Slot.insertMany(slotDocs)
        console.log('✅ Default Slots added.')
      }
    }
  } catch (error) {
    console.error('❌ Seeder Error:', error)
  }
}

export default seedDatabase
