import { Server } from 'socket.io';
import type { Server as HttpServer } from 'node:http';
import { env } from './config/env.js';

let io: Server | undefined;

export function initSocket(server: HttpServer) {
  io = new Server(server, { cors: { origin: env.CORS_ORIGIN, credentials: true } });
  io.on('connection', (socket) => {
    socket.on('clinic:join', (clinicId: string) => socket.join(clinicId));
    socket.on('clinic:leave', (clinicId: string) => socket.leave(clinicId));
  });
  return io;
}

export function getSocketServer() {
  return io;
}
