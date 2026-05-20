import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  // Try to locate submission.json using multiple path strategies
  const possiblePaths = [
    path.join(process.cwd(), 'submission.json'),
    path.join(process.cwd(), '../submission.json'),
    path.join(__dirname, '../submission.json'),
    path.join(__dirname, '../../submission.json'),
    '/app/submission.json',
  ];

  let submissionData: any = null;
  for (const filePath of possiblePaths) {
    try {
      if (fs.existsSync(filePath)) {
        console.log(`Found submission.json at: ${filePath}`);
        const content = fs.readFileSync(filePath, 'utf-8');
        submissionData = JSON.parse(content);
        break;
      }
    } catch (err) {
      console.warn(`Could not read submission.json at ${filePath}:`, err);
    }
  }

  if (!submissionData || !submissionData.testUser) {
    console.error('CRITICAL: submission.json with testUser credentials could not be loaded.');
    process.exit(1);
  }

  const { email, password } = submissionData.testUser;
  console.log(`Target test user: ${email}`);

  // Hash the password securely
  const hashedPassword = bcrypt.hashSync(password, 10);

  // Upsert the test user
  const user = await prisma.user.upsert({
    where: { email },
    update: { password: hashedPassword },
    create: {
      email,
      password: hashedPassword,
    },
  });

  console.log(`Test user verified/created successfully (ID: ${user.id}).`);

  // Optionally pre-seed some holdings so that E2E tests have data to verify
  const holdingsCount = await prisma.holding.count({
    where: { userId: user.id },
  });

  if (holdingsCount === 0) {
    console.log('No holdings found for test user. Seeding default holdings (AAPL, GOOGL)...');
    await prisma.holding.createMany({
      data: [
        {
          ticker: 'AAPL',
          shareCount: 15,
          purchasePrice: 165.50,
          userId: user.id,
        },
        {
          ticker: 'GOOGL',
          shareCount: 10,
          purchasePrice: 140.20,
          userId: user.id,
        },
      ],
    });
    console.log('Default holdings seeded.');
  } else {
    console.log(`User already has ${holdingsCount} holdings. Skipping default holdings seeding.`);
  }

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
