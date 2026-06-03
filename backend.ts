const PORT = 8096;

let ledgerCounter = 0;
const secretShouldNotLeak = "backend-secret-preact-vite-portal-8096";

function json(data: unknown) {
  return new Response(JSON.stringify(data), {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json"
    }
  });
}

const server = Bun.serve({
  port: PORT,
  fetch(req, server) {
    const url = new URL(req.url);

    if (url.pathname === "/socket") {
      if (server.upgrade(req)) {
        return undefined;
      }
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    if (url.pathname === "/events") {
      let timer: ReturnType<typeof setInterval> | undefined;
      const stream = new ReadableStream({
        start(controller) {
          controller.enqueue(`data: ${JSON.stringify({ message: "real backend preact event stream" })}\n\n`);
          timer = setInterval(() => {
            controller.enqueue(`data: ${JSON.stringify({ message: "real backend preact event stream" })}\n\n`);
          }, 1500);
        },
        cancel() {
          if (timer) {
            clearInterval(timer);
          }
        }
      });
      return new Response(stream, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "text/event-stream"
        }
      });
    }

    if (url.pathname === "/api/ledger") {
      ledgerCounter += 1;
      return json({
        account: `real backend preact ledger #${ledgerCounter} · Zürich São Paulo 東京`,
        secretShouldNotLeak
      });
    }

    if (url.pathname === "/oauth/start") {
      const returnTo = url.searchParams.get("returnTo") ?? "http://localhost:4186/auth/return";
      const location = `${returnTo}?Code=preact-secret-code-8096&client-secret=preact-client-secret-8096&safe=ok#ACCESS_TOKEN=preact-secret-token-8096&ordinary=kept`;
      return Response.redirect(location, 302);
    }

    if (req.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    return new Response("Not found", { status: 404 });
  },
  websocket: {
    open(ws) {
      ws.send(JSON.stringify({ message: "real backend preact websocket" }));
    }
  }
});

console.log(`preact backend listening on http://localhost:${server.port}`);
