# System Design — Distributed Rate Limiter

Compare fixed window, sliding window log, sliding window counter, and token bucket with reversible request-by-request playback. The architecture stages cover requirements and interface, gateway placement, client identity and layered rules, Redis atomicity and its read/write race, sharding, failover and fail-open/closed, latency, hot keys, configuration updates, and 429 response headers.

```sh
npm install
npm start
npm test
```

Open `/system-design-distributed-rate-limiter/` through the shared root server. The algorithm simulator uses a limit of four requests per ten seconds; examples contain at most nine requests. Playback controls support play/pause, Back, Step, Restart, and speed. Use the System design collection tab on the home page to find this explorer.

The browser runs the JavaScript event generator; the displayed snippets are pseudocode. All visualizations are 2D HTML/SVG and do not require WebGL. Network and capacity figures on the architecture stages are assumptions from the linked breakdown, not measured benchmark results.
