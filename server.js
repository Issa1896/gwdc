/* eslint-disable @typescript-eslint/no-require-imports */
// Ponto de entrada Node.js para deploy no Plesk (Phusion Passenger) ou PM2.
// No Plesk -> Node.js, defina "Arquivo de inicialização do aplicativo" como: server.js
const http = require("node:http");
const next = require("next");

const dev = process.env.NODE_ENV === "development";
const port = Number(process.env.PORT) || 3000;
const hostname = process.env.HOSTNAME || "0.0.0.0";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    const server = http.createServer(async (req, res) => {
      try {
        await handle(req, res);
      } catch (err) {
        console.error("gwdc: erro ao processar pedido", req.url, err);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader("content-type", "text/plain; charset=utf-8");
          res.end("Erro interno do servidor.");
        }
      }
    });

    const onListen = () => {
      console.log(`GWDC pronto em modo ${dev ? "development" : "production"} (porta ${port})`);
    };

    if (typeof PhusionPassenger !== "undefined") {
      server.listen("passenger", onListen);
    } else if (process.env.HOSTNAME) {
      server.listen(port, hostname, onListen);
    } else {
      server.listen(port, onListen);
    }

    const encerrar = (sinal) => {
      console.log(`gwdc: recebido ${sinal}, a encerrar servidor...`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGTERM", () => encerrar("SIGTERM"));
    process.on("SIGINT", () => encerrar("SIGINT"));
  })
  .catch((err) => {
    console.error("gwdc: falha ao iniciar o Next.js", err);
    process.exit(1);
  });
