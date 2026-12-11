import { runCollection } from "../src/lib/discovery/collector";

async function main() {
  console.log("Running AI Opportunity Radar discovery scan...");
  const result = await runCollection({ triggeredBy: "startup" });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
