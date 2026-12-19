import mongoose from "mongoose";
import { createApp } from "./app.ts";
import { env, isProd, LOCAL_DB } from "./env.ts";
import { sweepUnpaid } from "./lib/orders.ts";
import { Product } from "./models.ts";
import { seed } from "./seed/seed.ts";

const local = env.mongo === LOCAL_DB;
for (let i = 0; ; i++) {
  try {
    await mongoose.connect(env.mongo, { serverSelectionTimeoutMS: local ? 2000 : 15000 });
    break;
  } catch (err) {
    if (!local || i > 60) throw err;
    if (i === 0) console.log("Waiting for the local database (npm run db)...");
  }
}
await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
if (!isProd && !(await Product.estimatedDocumentCount())) await seed({ samples: true });

createApp().listen(env.port, () => console.log(`Rajani Jewels API on http://localhost:${env.port}`));
const sweep = () => sweepUnpaid().catch((e) => console.error("[sweep]", e));
void sweep();
setInterval(sweep, 5 * 60 * 1000).unref();
