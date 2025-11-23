import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = createServer(app);

// Armazenamento de estado em memória por sala
const roomStates = {};

// Configuração do Socket.io permitindo conexões de qualquer origem (CORS)
const io = new Server(server, {
  cors: {
    origin: "*", // Em produção, restrinja isso ao seu domínio
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log(`User Connected: ${socket.id} `);

  // Entrar em uma sala específica
  socket.on('join_room', (roomId) => {
    socket.join(roomId);
    console.log(`User with ID: ${socket.id} joined room: ${roomId} `);

    // Se já houver estado salvo para essa sala, envia para o usuário que acabou de entrar
    if (roomStates[roomId]) {
      socket.emit('receive_state', roomStates[roomId]);
    }
  });

  // Host envia atualização completa do estado
  socket.on('send_state', (data) => {
    // data: { roomId, state }
    if (data.roomId && data.state) {
      // Atualiza o estado armazenado
      roomStates[data.roomId] = data.state;
      // Envia para todos na sala (exceto o remetente, mas neste caso o host é a fonte da verdade)
      // Usamos .to().emit() para garantir que todos recebam, inclusive quem enviou se necessário, 
      // mas socket.to() exclui o remetente. O Host já tem o estado, então ok.
      socket.to(data.roomId).emit('receive_state', data.state);
    }
  });

  socket.on('disconnect', () => {
    console.log('User Disconnected', socket.id);
  });
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`SERVER RUNNING ON PORT ${PORT} `);
});
