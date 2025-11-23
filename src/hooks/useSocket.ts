import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

// Use the same hostname but port 3000 for the server
const SERVER_URL = `http://${window.location.hostname}:3000`;

export const useSocket = () => {
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);

    useEffect(() => {
        const socketInstance = io(SERVER_URL);

        socketInstance.on('connect', () => {
            setIsConnected(true);
            console.log('Connected to server');
        });

        socketInstance.on('disconnect', () => {
            setIsConnected(false);
            console.log('Disconnected from server');
        });

        setSocket(socketInstance);

        return () => {
            socketInstance.disconnect();
        };
    }, []);

    return { socket, isConnected };
};
