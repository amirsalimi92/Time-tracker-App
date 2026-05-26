import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Default location
  const location = await prisma.location.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Hauptstandort',
      address: 'Musterstraße 1, 10115 Berlin',
      timezone: 'Europe/Berlin',
    },
  });
  console.log('Location:', location.name);

  // Default super admin
  const passwordHash = await bcrypt.hash('admin123', 12);
  const admin = await prisma.employee.upsert({
    where: { adminUsername: 'admin' },
    update: {},
    create: {
      fullName: 'Super Administrator',
      role: 'super_admin',
      adminUsername: 'admin',
      adminPasswordHash: passwordHash,
      languagePreference: 'de',
    },
  });
  console.log('Super admin:', admin.adminUsername);

  // Test employee for kiosk login
  const testEmployee = await prisma.employee.upsert({
    where: { alias: 'test123' },
    update: {},
    create: {
      fullName: 'Test Mitarbeiter',
      role: 'employee',
      locationId: location.id,
      alias: 'test123',
      languagePreference: 'de',
    },
  });
  console.log('Test employee:', testEmployee.fullName, '(alias: test123)');

  // Default system settings
  await prisma.systemSetting.upsert({
    where: { locationId_key: { locationId: location.id, key: 'kiosk_active' } },
    update: {},
    create: { locationId: location.id, key: 'kiosk_active', value: true as any },
  });
  await prisma.systemSetting.upsert({
    where: { locationId_key: { locationId: location.id, key: 'max_break_minutes' } },
    update: {},
    create: { locationId: location.id, key: 'max_break_minutes', value: 60 as any },
  });
  console.log('Settings seeded');
}

main().catch(console.error).finally(() => prisma.$disconnect());
