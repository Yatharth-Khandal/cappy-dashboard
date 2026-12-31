import { PrismaClient } from '@prisma/client';

type PrismaGlobal = typeof globalThis & {
  prisma?: PrismaClient;
};

const prismaGlobal = globalThis as PrismaGlobal;

export function getDb(): PrismaClient {
  if (prismaGlobal.prisma === undefined) {
    prismaGlobal.prisma = new PrismaClient();
  }

  return prismaGlobal.prisma;
}
