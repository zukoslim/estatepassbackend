import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'

dotenv.config()

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
})

const prisma = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding database...')

  // ============================================
  // SUPERADMINS
  // ============================================
  const superAdmin1Password = await bcrypt.hash('SuperAdmin@123', 12)
  const superAdmin1 = await prisma.user.upsert({
    where: { email: 'superadmin@estatepass.com' },
    update: {},
    create: {
      firstName: 'Zuko',
      lastName: 'Admin',
      email: 'superadmin@estatepass.com',
      phone: '+2348000000001',
      password: superAdmin1Password,
      role: 'SUPERADMIN',
      isFirstLogin: false,
    },
  })
  console.log('✅ SuperAdmin 1:', superAdmin1.email)

  const superAdmin2Password = await bcrypt.hash('SuperAdmin@456', 12)
  const superAdmin2 = await prisma.user.upsert({
    where: { email: 'superadmin2@estatepass.com' },
    update: {},
    create: {
      firstName: 'Tunde',
      lastName: 'Admin',
      email: 'superadmin2@estatepass.com',
      phone: '+2348000000002',
      password: superAdmin2Password,
      role: 'SUPERADMIN',
      isFirstLogin: false,
    },
  })
  console.log('✅ SuperAdmin 2:', superAdmin2.email)

  // ============================================
  // ESTATE 1 — Greenview
  // ============================================
  const estate1 = await prisma.estate.upsert({
    where: { code: 'GREENVIEW01' },
    update: {},
    create: {
      name: 'Greenview Estate',
      address: '1 Greenview Road',
      city: 'Lagos',
      state: 'Lagos',
      country: 'Nigeria',
      code: 'GREENVIEW01',
      isActive: true,
    },
  })
  console.log('✅ Estate 1:', estate1.name)

  // CSO for Estate 1
  const cso1Password = await bcrypt.hash('Cso@12345', 12)
  const cso1 = await prisma.user.upsert({
    where: { email: 'cso@greenview.com' },
    update: {},
    create: {
      firstName: 'Emeka',
      lastName: 'Johnson',
      email: 'cso@greenview.com',
      phone: '+2348011111111',
      password: cso1Password,
      role: 'ADMIN',
      isFirstLogin: false,
      estateId: estate1.id,
    },
  })
  console.log('✅ CSO (Greenview):', cso1.email)

  // Guard for Estate 1
  const guard1Password = await bcrypt.hash('Guard@1234', 12)
  const guard1 = await prisma.user.upsert({
    where: { email: 'guard@greenview.com' },
    update: {},
    create: {
      firstName: 'Mike',
      lastName: 'Okafor',
      email: 'guard@greenview.com',
      phone: '+2348022222222',
      password: guard1Password,
      role: 'GUARD',
      isFirstLogin: false,
      estateId: estate1.id,
    },
  })
  console.log('✅ Guard (Greenview):', guard1.email)

  // Resident 1 for Estate 1
  const resident1Password = await bcrypt.hash('Resident@123', 12)
  const resident1 = await prisma.user.upsert({
    where: { email: 'jane@greenview.com' },
    update: {},
    create: {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane@greenview.com',
      phone: '+2348033333333',
      password: resident1Password,
      role: 'RESIDENT',
      isFirstLogin: false,
      estateId: estate1.id,
      unitNumber: 'A-12',
      blockNumber: 'A',
      houseAddress: '12 Greenview Road',
      livingAlone: false,
      occupantCount: 3,
      emergencyContactName: 'John Smith',
      emergencyContactPhone: '+2348044444444',
    },
  })
  console.log('✅ Resident 1 (Greenview):', resident1.email)

  // Resident 2 for Estate 1
  const resident2Password = await bcrypt.hash('Resident@456', 12)
  const resident2 = await prisma.user.upsert({
    where: { email: 'bob@greenview.com' },
    update: {},
    create: {
      firstName: 'Bob',
      lastName: 'Williams',
      email: 'bob@greenview.com',
      phone: '+2348055555555',
      password: resident2Password,
      role: 'RESIDENT',
      isFirstLogin: false,
      estateId: estate1.id,
      unitNumber: 'B-05',
      blockNumber: 'B',
      houseAddress: '5 Greenview Road',
      livingAlone: true,
      occupantCount: 1,
    },
  })
  console.log('✅ Resident 2 (Greenview):', resident2.email)

  // ============================================
  // ESTATE 2 — Sunrise Gardens (to test multi-tenant)
  // ============================================
  const estate2 = await prisma.estate.upsert({
    where: { code: 'SUNRISE01' },
    update: {},
    create: {
      name: 'Sunrise Gardens',
      address: '5 Sunrise Avenue',
      city: 'Abuja',
      state: 'FCT',
      country: 'Nigeria',
      code: 'SUNRISE01',
      isActive: true,
    },
  })
  console.log('✅ Estate 2:', estate2.name)

  // CSO for Estate 2
  const cso2Password = await bcrypt.hash('Cso@56789', 12)
  const cso2 = await prisma.user.upsert({
    where: { email: 'cso@sunrise.com' },
    update: {},
    create: {
      firstName: 'Amina',
      lastName: 'Bello',
      email: 'cso@sunrise.com',
      phone: '+2348066666666',
      password: cso2Password,
      role: 'ADMIN',
      isFirstLogin: false,
      estateId: estate2.id,
    },
  })
  console.log('✅ CSO (Sunrise):', cso2.email)

  // Guard for Estate 2
  const guard2Password = await bcrypt.hash('Guard@5678', 12)
  const guard2 = await prisma.user.upsert({
    where: { email: 'guard@sunrise.com' },
    update: {},
    create: {
      firstName: 'Chidi',
      lastName: 'Nwosu',
      email: 'guard@sunrise.com',
      phone: '+2348077777777',
      password: guard2Password,
      role: 'GUARD',
      isFirstLogin: false,
      estateId: estate2.id,
    },
  })
  console.log('✅ Guard (Sunrise):', guard2.email)

  // Resident for Estate 2
  const resident3Password = await bcrypt.hash('Resident@789', 12)
  const resident3 = await prisma.user.upsert({
    where: { email: 'ada@sunrise.com' },
    update: {},
    create: {
      firstName: 'Ada',
      lastName: 'Obi',
      email: 'ada@sunrise.com',
      phone: '+2348088888888',
      password: resident3Password,
      role: 'RESIDENT',
      isFirstLogin: false,
      estateId: estate2.id,
      unitNumber: 'C-03',
      blockNumber: 'C',
      houseAddress: '3 Sunrise Avenue',
      livingAlone: true,
      occupantCount: 1,
    },
  })
  console.log('✅ Resident (Sunrise):', resident3.email)

  // ============================================
  // SUMMARY
  // ============================================
  console.log('')
  console.log('🎉 Seeding complete!')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('SUPERADMINS (no estate)')
  console.log('  superadmin@estatepass.com   / SuperAdmin@123')
  console.log('  superadmin2@estatepass.com  / SuperAdmin@456')
  console.log('')
  console.log('GREENVIEW ESTATE (Lagos)')
  console.log('  CSO:      cso@greenview.com      / Cso@12345')
  console.log('  Guard:    guard@greenview.com     / Guard@1234')
  console.log('  Resident: jane@greenview.com      / Resident@123')
  console.log('  Resident: bob@greenview.com       / Resident@456')
  console.log('')
  console.log('SUNRISE GARDENS (Abuja)')
  console.log('  CSO:      cso@sunrise.com         / Cso@56789')
  console.log('  Guard:    guard@sunrise.com        / Guard@5678')
  console.log('  Resident: ada@sunrise.com          / Resident@789')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })