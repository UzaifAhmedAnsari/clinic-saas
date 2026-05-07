import { existsSync, readFileSync } from 'node:fs';

const requiredFiles = [
  'README.md',
  '.env.example',
  'docker-compose.yml',
  'docker-compose.prod.yml',
  '.github/workflows/ci.yml',
  'prisma/schema.prisma',
  'prisma/seed.ts',
  'docs/api-reference.md',
  'docs/architecture.md',
  'docs/deployment.md',
  'docs/qa-checklist.md',
  'docs/final-verification.md',
  'docs/demo-script.md',
  'docs/screenshots.md',
  'docs/phase-10-final-polish.md',
  'docs/phase-11-product-grade-saas-polish.md',
  'docs/phase-12-modern-saas-expansion.md',
  'apps/web/components/public/chat-widget.tsx',
  'apps/web/components/public/contact-sales-form.tsx',
  'apps/web/app/(public)/solutions/page.tsx',
  'apps/web/app/(public)/integrations/page.tsx',
  'apps/web/app/(public)/enterprise/page.tsx',
  'apps/web/app/(public)/help/page.tsx',
  'apps/web/app/(public)/resources/page.tsx',
  'apps/web/app/(public)/resources/email-templates/page.tsx',
  'apps/web/app/(public)/blog/page.tsx',
  'apps/web/app/(auth)/forgot-password/page.tsx',
  'apps/web/app/(auth)/reset-password/page.tsx',
  'apps/api/src/routes/support.routes.ts',
  'apps/api/src/routes/payments.routes.ts',
  'apps/api/src/routes/email.routes.ts',
  'apps/web/components/public/site-shell.tsx',
  'apps/web/app/(public)/about/page.tsx',
  'apps/web/app/(public)/customers/page.tsx',
  'apps/web/app/(public)/security/page.tsx',
  'apps/web/app/(public)/contact/page.tsx',
  'apps/web/features/auth/profile-client.tsx',
  'apps/web/app/(clinic-admin)/admin/profile/page.tsx',
  'apps/web/app/(doctor)/doctor/profile/page.tsx',
  'apps/web/app/(reception)/reception/profile/page.tsx',
  'apps/web/app/(super-admin)/super-admin/profile/page.tsx',
  'postman/clinicops.postman_collection.json',
  'apps/api/src/app.ts',
  'apps/api/src/routes/health.routes.ts',
  'apps/api/src/routes/audit.routes.ts',
  'apps/api/src/routes/staff.routes.ts',
  'apps/web/Dockerfile',
  'apps/web/app/(public)/book/[clinicSlug]/page.tsx',
  'apps/web/app/(clinic-admin)/admin/reports/page.tsx',
  'apps/web/app/(reception)/reception/queue/page.tsx',
  'apps/web/app/(doctor)/doctor/consultations/[appointmentId]/page.tsx',
  'apps/web/app/(patient)/patient/invoices/page.tsx'
];

const requiredPostmanFolders = ['Auth', 'Clinics', 'Members', 'Doctors', 'Patients', 'Appointments', 'Queue', 'Visit Notes', 'Billing', 'Analytics', 'AI', 'Support', 'Email Templates', 'Payments and Subscriptions'];
const requiredEnv = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'CORS_ORIGIN', 'NEXT_PUBLIC_API_URL', 'AI_PROVIDER'];
const requiredDemoAccounts = ['super@clinicops.dev', 'admin@clinicops.dev', 'doctor@clinicops.dev', 'reception@clinicops.dev', 'patient@clinicops.dev'];

const failures = [];
for (const file of requiredFiles) {
  if (!existsSync(file)) failures.push(`Missing required file: ${file}`);
}

if (existsSync('.env.example')) {
  const env = readFileSync('.env.example', 'utf8');
  for (const key of requiredEnv) {
    if (!env.includes(`${key}=`)) failures.push(`Missing .env.example key: ${key}`);
  }
}

if (existsSync('prisma/seed.ts')) {
  const seed = readFileSync('prisma/seed.ts', 'utf8');
  for (const account of requiredDemoAccounts) {
    if (!seed.includes(account)) failures.push(`Missing demo seed account: ${account}`);
  }
}

if (existsSync('postman/clinicops.postman_collection.json')) {
  const postman = JSON.parse(readFileSync('postman/clinicops.postman_collection.json', 'utf8'));
  const folderNames = new Set((postman.item ?? []).map((item) => item.name));
  for (const folder of requiredPostmanFolders) {
    if (!folderNames.has(folder)) failures.push(`Missing Postman folder: ${folder}`);
  }
}

if (failures.length > 0) {
  console.error('ClinicOps structure verification failed:');
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log('ClinicOps structure verification passed.');
