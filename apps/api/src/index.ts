import http from 'node:http';
import { app } from './app.js';
import { env } from './config/env.js';
import { initSocket } from './socket.js';

const server = http.createServer(app);
initSocket(server);

server.listen(env.API_PORT, () => {
  console.log(`ClinicOps API listening on http://localhost:${env.API_PORT}/api/v1`);
});
