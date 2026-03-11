import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../src/generated/prisma/client'
import dotenv from 'dotenv'
dotenv.config()

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

async function main() {
  const user = await prisma.user.findUnique({ 
    where: { email: 'guard@greenview.com' } 
  })
  console.log('User found:', !!user)
  console.log('Role:', user?.role)
  console.log('IsActive:', user?.isActive)
  const match = await bcrypt.compare('Guard@1234', user!.password)
  console.log('Password match:', match)
  await prisma.$disconnect()
}

main()