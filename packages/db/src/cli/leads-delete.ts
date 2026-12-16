// pnpm leads:delete <email-or-whatsapp-number>   |   pnpm leads:delete --id <lead-uuid>
// For "please delete my data" requests. Removes the contact; anonymous stats are kept.
import { z } from "zod";
import { createDb } from "../client";
import { deleteLeadById, deleteLeadsByContact } from "../leads";
import { loadRootEnv } from "./env-file";

async function main() {
  loadRootEnv();
  const args = process.argv.slice(2);
  if (args.length === 0) {
    console.error("Usage: pnpm leads:delete <email or phone>   |   pnpm leads:delete --id <uuid>");
    process.exit(2);
  }
  const { db, close } = createDb();
  try {
    let n: number;
    if (args[0] === "--id") {
      const id = z.uuid().parse(args[1]);
      n = await deleteLeadById(db, id);
    } else {
      n = await deleteLeadsByContact(db, args.join(" "));
    }
    console.log(`Deleted ${n} lead(s).`);
  } finally {
    await close();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
