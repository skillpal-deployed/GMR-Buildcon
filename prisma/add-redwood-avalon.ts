import "../server/env";
import { PrismaClient } from "@prisma/client";
import { REDWOOD_AVALON } from "./data/redwood-avalon";

// One-off: adds the Redwood Avalon completed project if it isn't there yet.
// Never overwrites — edit it from the admin dashboard after that.
//   npx tsx prisma/add-redwood-avalon.ts
const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.project.findUnique({ where: { slug: REDWOOD_AVALON.slug } });
  if (existing) {
    console.log(`• ${REDWOOD_AVALON.slug} already exists (id ${existing.id}) — left unchanged`);
    return;
  }
  const created = await prisma.project.create({ data: REDWOOD_AVALON });
  console.log(`✓ created ${created.slug} (id ${created.id}, ${created.status})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
