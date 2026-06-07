# Cloudflare Artifacts Remote Binding Repro

This repo collects small reproductions for a local Wrangler/Miniflare remote
binding failure. The common symptom is:

```text
Error: WebSocket connection failed.
```

The failure happens before Artifacts repo creation runs. Wrangler remote
bindings expose remote resources to the local Worker over a WebSocket RPC
channel. In the failing state, Cloudflare remote preview accepts normal HTTP
requests but rejects WebSocket upgrades with:

```text
HTTP/1.1 400 Bad Request
error code: 1031
```

## Layout

```text
.
├── scripts/repro-empty-remote-binding.mjs
├── src/artifacts-worker.ts
├── src/empty-worker.js
├── src/ws-worker.js
├── wrangler.artifacts.jsonc
├── wrangler.empty.jsonc
└── wrangler.ws.jsonc
```

There are three repro paths:

1. `repro:empty` calls `env.ARTIFACTS.create()` through `getPlatformProxy()`
   using `src/empty-worker.js`.
2. `dev:remote-ws` proves that plain remote preview WebSockets fail even without
   Artifacts.
3. `dev:artifacts` runs the Cloudflare Artifacts example Worker in
   `src/artifacts-worker.ts` and exhibits the same local remote-binding failure.

## Prerequisites

Wrangler auth must already be configured for the Cloudflare account.

Install the root repro dependencies:

```sh
pnpm install
```

Both Artifacts repro configs use namespace `default`. Change the namespace in
`wrangler.empty.jsonc` and `wrangler.artifacts.jsonc` if your account uses a
different Artifacts namespace.

## Repro 1: Direct Remote Binding

This is the smallest reproduction of the Artifacts remote-binding call.

```sh
WRANGLER_LOG=debug pnpm repro:empty
```

Expected failure:

```text
calling env.ARTIFACTS.create("debug__remote-binding-...")
failed {
  name: "Error",
  message: "WebSocket connection failed."
}
```

Relevant Wrangler log shape:

```text
⎔ Establishing remote connection...
⎔ Starting remote preview...
[wrangler-ProxyWorker:info] Ready on http://localhost:<port>
[wrangler-ProxyWorker:info] GET / 400 Bad Request
```

## Repro 2: Plain Remote Preview WebSocket

This removes Artifacts entirely. It starts a Worker that returns `200` for HTTP
and accepts a WebSocket upgrade in user code.

Terminal 1:

```sh
pnpm dev:remote-ws
```

Terminal 2:

```sh
pnpm curl:http
pnpm curl:ws
```

Expected HTTP result:

```text
HTTP/1.1 200 OK
http ok
```

Expected WebSocket result when the issue is present:

```text
HTTP/1.1 400 Bad Request
error code: 1031
```

This demonstrates that the failure is not specific to Artifacts. WebSocket
upgrades to Cloudflare remote preview are rejected before the Worker code sees
the request.

## Repro 3: Artifacts Worker

`src/artifacts-worker.ts` is the Cloudflare Artifacts example Worker. It is
served by `wrangler.artifacts.jsonc`. Its `POST /repos` route calls:

```ts
await env.ARTIFACTS.create(repoName);
```

Terminal 1:

```sh
pnpm dev:artifacts
```

Terminal 2:

```sh
pnpm create:artifacts
```

Expected failure:

```text
HTTP/1.1 500 Internal Server Error
```

The Worker log contains the same root error:

```text
Error: WebSocket connection failed.
```

## Interpretation

If all three repros fail as described:

- HTTP remote preview works.
- Plain WebSocket remote preview fails with Cloudflare `1031`.
- Artifacts local remote bindings fail because they depend on that WebSocket
  preview transport.
