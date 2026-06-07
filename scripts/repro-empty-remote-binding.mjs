import { getPlatformProxy } from "wrangler";

const proxy = await getPlatformProxy({
  configPath: "wrangler.empty.jsonc",
});

try {
  const repoName = `debug__remote-binding-${Date.now()}`;
  console.log(`calling env.ARTIFACTS.create(${JSON.stringify(repoName)})`);
  const repo = await proxy.env.ARTIFACTS.create(repoName);
  console.log("created", repo);
} catch (error) {
  console.error("failed", {
    name: error?.name,
    message: error?.message,
    stack: error?.stack,
  });
  process.exitCode = 1;
} finally {
  await proxy.dispose();
}
