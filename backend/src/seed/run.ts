/** npm run seed [-- --samples | --remove-samples]. Adds anything missing; never overwrites what you have edited. */
import mongoose from "mongoose";
import { env } from "../env.ts";
import { removeSamples, seed } from "./seed.ts";

await mongoose.connect(env.mongo);
if (process.argv.includes("--remove-samples")) await removeSamples();
else await seed({ samples: process.argv.includes("--samples") });
await mongoose.disconnect();
