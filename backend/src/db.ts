/** Local development database: a real mongod with its files in backend/.data, so nothing needs installing. Run with `npm run db`. */
import fs from "node:fs";
import path from "node:path";
import { MongoMemoryServer } from "mongodb-memory-server";
import { serverRoot } from "./env.ts";

const dbPath = path.join(serverRoot, ".data", "db");
fs.mkdirSync(dbPath, { recursive: true });
const mongod = await MongoMemoryServer.create({ instance: { port: 27027, dbPath, storageEngine: "wiredTiger", dbName: "perfcat" } });
console.log(`Local MongoDB ready at ${mongod.getUri("perfcat")}`);
const stop = async () => { await mongod.stop({ doCleanup: false }); process.exit(0); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
