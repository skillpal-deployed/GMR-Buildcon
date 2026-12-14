import "../server/env";
import { PrismaClient, type Prisma } from "@prisma/client";
import { REDWOOD_AVALON } from "./data/redwood-avalon";
import { REDWOOD_ATHARVA } from "./data/redwood-atharva";

// One-off: adds the completed (past) projects that aren't in the database yet.
// Never overwrites — edit them from the admin dashboard after that.
//   npx tsx prisma/add-past-projects.ts
const PAST_PROJECTS: Prisma.ProjectCreateInput[] = [REDWOOD_AVALON, REDWOOD_ATHARVA];

const prisma = new PrismaClient();

async function main() {
  for (const data of PAST_PROJECTS) {
    const existing = await prisma.project.findUnique({ where: { slug: data.slug } });
    if (existing) {
      console.log(`• ${data.slug} already exists (id ${existing.id}) — left unchanged`);
      continue;
    }
    const created = await prisma.project.create({ data });
    console.log(`✓ created ${created.slug} (id ${created.id}, ${created.status})`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
