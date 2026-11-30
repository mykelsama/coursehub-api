#!/usr/bin/env node
/**
 * Prueba de carga BÁSICA para un entorno local.
 *
 * Mide latencia y códigos de estado de una ruta bajo un número pequeño y
 * controlado de solicitudes. No certifica capacidad ni escalabilidad.
 *
 * Uso:
 *   node scripts/load-test.mjs --url http://localhost:3000/v1/courses \
 *     --requests 150 --concurrency 10 [--token <jwt>]
 *
 * Límites de seguridad: solo destinos locales (localhost, 127.0.0.1, ::1),
 * máximo 1000 solicitudes y 20 concurrentes.
 */
import { parseArgs } from 'node:util';

const MAX_REQUESTS = 1000;
const MAX_CONCURRENCY = 20;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

const { values } = parseArgs({
  options: {
    url: { type: 'string' },
    requests: { type: 'string', default: '100' },
    concurrency: { type: 'string', default: '5' },
    token: { type: 'string' },
  },
});

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(2);
}

if (!values.url) fail('falta --url');
const target = new URL(values.url);
if (!LOCAL_HOSTS.has(target.hostname)) {
  fail(`solo se permiten destinos locales; recibido "${target.hostname}"`);
}

const total = Number(values.requests);
const concurrency = Number(values.concurrency);
if (!Number.isInteger(total) || total < 1 || total > MAX_REQUESTS) {
  fail(`--requests debe estar entre 1 y ${MAX_REQUESTS}`);
}
if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_CONCURRENCY) {
  fail(`--concurrency debe estar entre 1 y ${MAX_CONCURRENCY}`);
}

const headers = values.token ? { Authorization: `Bearer ${values.token}` } : {};
const latencies = [];
const statuses = new Map();
let networkErrors = 0;
let next = 0;

async function worker() {
  while (next < total) {
    next += 1;
    const startedAt = performance.now();
    try {
      const response = await fetch(target, { headers });
      await response.arrayBuffer();
      statuses.set(response.status, (statuses.get(response.status) ?? 0) + 1);
    } catch {
      networkErrors += 1;
    }
    latencies.push(performance.now() - startedAt);
  }
}

const startedAt = performance.now();
await Promise.all(Array.from({ length: concurrency }, worker));
const durationMs = performance.now() - startedAt;

latencies.sort((a, b) => a - b);
const percentile = (p) =>
  latencies[Math.min(latencies.length - 1, Math.ceil((p / 100) * latencies.length) - 1)];
const round = (n) => Math.round(n * 10) / 10;

const report = {
  route: `GET ${target.pathname}${target.search}`,
  authenticated: Boolean(values.token),
  requests: total,
  concurrency,
  durationMs: round(durationMs),
  requestsPerSecond: round((total / durationMs) * 1000),
  statusCodes: Object.fromEntries([...statuses].sort(([a], [b]) => a - b)),
  networkErrors,
  latencyMs: {
    min: round(latencies[0]),
    p50: round(percentile(50)),
    p95: round(percentile(95)),
    p99: round(percentile(99)),
    max: round(latencies.at(-1)),
  },
};

console.log(JSON.stringify(report, null, 2));
