export default {
  fetch(request) {
    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      pair[1].accept();
      pair[1].send("websocket ok");
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    return new Response("http ok");
  },
};
