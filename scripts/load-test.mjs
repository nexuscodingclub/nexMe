/**
 * Load test script for a STAGING / TEST deployment only (never production).
 * Simulates 300 code-check + context/health requests over 5 minutes (1 req/s).
 *
 * Usage:
 *   LOAD_TEST_URL=https://your-test-app.vercel.app \
 *   LOAD_TEST_CODE=ABCD-2345 \
 *   LOAD_TEST_CONFIRM=test-only \
 *   node scripts/load-test.mjs
 */

const baseUrl = process.env.LOAD_TEST_URL?.replace(/\/+$/, "");
const accessCode = process.env.LOAD_TEST_CODE;
const confirm = process.env.LOAD_TEST_CONFIRM;
const totalRequests = Number(process.env.LOAD_TEST_COUNT ?? "300");
const durationMs = Number(process.env.LOAD_TEST_DURATION_MS ?? String(5 * 60 * 1000));

if (!baseUrl || !accessCode || confirm !== "test-only") {
  console.error(
    "Set LOAD_TEST_URL, LOAD_TEST_CODE, and LOAD_TEST_CONFIRM=test-only to run against a test deployment.",
  );
  process.exit(1);
}

const intervalMs = Math.max(50, Math.floor(durationMs / totalRequests));
const latencies = [];
let failures = 0;

async function runSingle(index) {
  const start = performance.now();
  try {
    const res = await fetch(`${baseUrl}/api/codes/check`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: baseUrl,
      },
      body: JSON.stringify({ code: accessCode }),
    });
    if (!res.ok) {
      failures += 1;
    }
  } catch {
    failures += 1;
  } finally {
    latencies.push(performance.now() - start);
    if ((index + 1) % 50 === 0) {
      console.log(`Completed ${index + 1}/${totalRequests}`);
    }
  }
}

async function main() {
  console.log(
    `Starting ${totalRequests} requests over ${Math.round(durationMs / 1000)}s against ${baseUrl}`,
  );
  const jobs = [];
  for (let i = 0; i < totalRequests; i++) {
    jobs.push(runSingle(i));
    if (i < totalRequests - 1) {
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
  await Promise.all(jobs);

  latencies.sort((a, b) => a - b);
  const p50 = latencies[Math.floor(latencies.length * 0.5)] ?? 0;
  const p95 = latencies[Math.floor(latencies.length * 0.95)] ?? 0;
  const errorRate = (failures / totalRequests) * 100;

  console.log(
    JSON.stringify(
      {
        totalRequests,
        failures,
        errorRatePercent: Number(errorRate.toFixed(2)),
        p50Ms: Math.round(p50),
        p95Ms: Math.round(p95),
      },
      null,
      2,
    ),
  );

  if (errorRate >= 1 || p95 > 2000) {
    process.exit(1);
  }
}

main();
