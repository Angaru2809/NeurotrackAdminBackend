/**
 * Planes SaaS por defecto para NeuroTrack Kids.
 * Uso: npm run seed:subscription-plans
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PLANS = [
  {
    code: 'starter',
    name: 'Starter',
    description: 'Ideal para jardines pequeños en fase de prueba',
    priceMonthly: 149000,
    maxStudents: 50,
    maxTeachers: 5,
    maxCampuses: 1,
    featuresJson: ['Dashboard básico', 'Observaciones diarias', 'Alertas IA'],
  },
  {
    code: 'growth',
    name: 'Growth',
    description: 'Para instituciones en crecimiento con múltiples grupos',
    priceMonthly: 349000,
    maxStudents: 200,
    maxTeachers: 20,
    maxCampuses: 2,
    featuresJson: ['Todo Starter', 'Mensajería padres-docentes', 'Reportes avanzados'],
  },
  {
    code: 'enterprise',
    name: 'Enterprise',
    description: 'Cobertura completa multi-sede y soporte prioritario',
    priceMonthly: 799000,
    maxStudents: 1000,
    maxTeachers: 100,
    maxCampuses: 10,
    featuresJson: ['Todo Growth', 'Multi-campus', 'API dedicada', 'Soporte prioritario'],
  },
];

async function main() {
  for (const plan of PLANS) {
    await prisma.subscriptionPlan.upsert({
      where: { code: plan.code },
      create: plan,
      update: {
        name: plan.name,
        description: plan.description,
        priceMonthly: plan.priceMonthly,
        maxStudents: plan.maxStudents,
        maxTeachers: plan.maxTeachers,
        maxCampuses: plan.maxCampuses,
        featuresJson: plan.featuresJson,
        status: 'active',
      },
    });
    console.log(`Plan seeded: ${plan.code}`);
  }

  const institutions = await prisma.institution.findMany({
    where: { deletedAt: null },
    take: 4,
    orderBy: { createdAt: 'asc' },
  });

  const starter = await prisma.subscriptionPlan.findUnique({ where: { code: 'starter' } });
  const growth = await prisma.subscriptionPlan.findUnique({ where: { code: 'growth' } });

  if (starter && institutions[0]) {
    const existing = await prisma.institutionSubscription.findFirst({
      where: { institutionId: institutions[0].id },
    });
    if (!existing) {
      const renewal = new Date();
      renewal.setMonth(renewal.getMonth() + 1);
      await prisma.institutionSubscription.create({
        data: {
          institutionId: institutions[0].id,
          planId: starter.id,
          status: 'active',
          billingCycle: 'monthly',
          startDate: new Date(),
          renewalDate: renewal,
        },
      });
      console.log(`Subscription demo: ${institutions[0].name} → Starter`);
    }
  }

  if (growth && institutions[1]) {
    const existing = await prisma.institutionSubscription.findFirst({
      where: { institutionId: institutions[1].id },
    });
    if (!existing) {
      const renewal = new Date();
      renewal.setMonth(renewal.getMonth() + 1);
      await prisma.institutionSubscription.create({
        data: {
          institutionId: institutions[1].id,
          planId: growth.id,
          status: 'trial',
          billingCycle: 'monthly',
          startDate: new Date(),
          renewalDate: renewal,
        },
      });
      console.log(`Subscription demo: ${institutions[1].name} → Growth (trial)`);
    }
  }

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
