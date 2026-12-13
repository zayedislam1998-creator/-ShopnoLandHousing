import readline from 'readline/promises'
import { stdin as input, stdout as output } from 'process'
import bcrypt from 'bcryptjs'
import { PrismaClient, UserRole } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const rl = readline.createInterface({ input, output })

  try {
    console.log('\n=== ShopnoLand Housing — Create Admin User ===\n')

    const emailInput = await rl.question('Admin Email: ')
    const email = emailInput.trim().toLowerCase()
    if (!email || !email.includes('@')) {
      throw new Error('Please provide a valid email address.')
    }

    const firstNameInput = await rl.question('First Name (default: ShopnoLand): ')
    const firstName = firstNameInput.trim() || 'ShopnoLand'

    const lastNameInput = await rl.question('Last Name (default: Admin): ')
    const lastName = lastNameInput.trim() || 'Admin'

    const password = await rl.question('Password (min 6 chars): ')
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters long.')
    }

    const confirmPassword = await rl.question('Confirm Password: ')
    if (password !== confirmPassword) {
      throw new Error('Passwords do not match.')
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const user = await prisma.user.upsert({
      where: { email },
      update: {
        passwordHash,
        firstName,
        lastName,
        role: UserRole.ADMIN,
        isActive: true,
      },
      create: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: UserRole.ADMIN,
        isActive: true,
      },
    })

    console.log(`\nAdmin user ready: ${user.email} (role: ${user.role})\n`)
  } finally {
    rl.close()
    await prisma.$disconnect()
  }
}

main().catch((err) => {
  console.error('\nFailed to create admin:', err instanceof Error ? err.message : err)
  process.exit(1)
})
