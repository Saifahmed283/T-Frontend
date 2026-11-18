import { defineConfig as composer } from "@prisma/composer/config";
import { nodeBuild } from "@prisma/composer/node/control";
import { prismaCloud, prismaState } from "@prisma/composer-prisma-cloud/control";
import { defineConfig as orm } from "@prisma/orm-postgres/config";
import { definePrismaConfig } from "prisma/config";

export default definePrismaConfig({
  // The data contract is empty (the frontend owns no tables); the baseline
  // migration under migrations/ brings an empty database to it.
  orm: orm({
    contract: "./src/prisma/contract.prisma",
    db: { connection: process.env.DATABASE_URL ?? "postgres://127.0.0.1:5432/template1" },
  }),
  composer: composer({
    entry: "./module.mjs",
    extensions: [prismaCloud(), nodeBuild()],
    state: prismaState(),
  }),
});
