import "dotenv/config"

import { connectDB } from "../src/config/db.js"
import { Device } from "../src/models/Device.js"

// Deletes every seeded demo device (from `npm run seed`). Safe to run against a real
// database — it only touches the Device collection, and only rows, never the schema.
// Requires --yes to avoid an accidental run: `node scripts/clear-demo-data.js --yes`
// Point it at a different database by setting MONGODB_URI before running it, e.g.
// `MONGODB_URI="<production-uri>" node scripts/clear-demo-data.js --yes`

if (!process.argv.includes("--yes")) {
  console.log("This deletes every device in the database. Re-run with --yes to confirm:")
  console.log("  node scripts/clear-demo-data.js --yes")
  process.exit(1)
}

await connectDB()
const { deletedCount } = await Device.deleteMany({})
console.log(`Deleted ${deletedCount} device(s).`)
process.exit(0)
