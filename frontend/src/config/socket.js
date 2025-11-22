import socket from 'socket.io-client';


let socketInstance = null;


export const initializeSocket = (projectId) => {

    socketInstance = socket(import.meta.env.VITE_API_URL || 'http://localhost:3000', {
        auth: {
            token: localStorage.getItem('token')
        },
        query: {
            projectId
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5
    });

    socketInstance.on('connect', () => {
        console.log('✓ Socket connected');
    });

    socketInstance.on('disconnect', (reason) => {
        console.log('✗ Socket disconnected:', reason);
    });

    socketInstance.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
    });

    socketInstance.on('reconnect', (attemptNumber) => {
        console.log('✓ Socket reconnected after', attemptNumber, 'attempts');
    });

    socketInstance.on('reconnect_failed', () => {
        console.error('✗ Socket reconnection failed');
        alert('Lost connection to server. Please refresh the page.');
    });

    return socketInstance;

}

export const receiveMessage = (eventName, cb) => {
    if (socketInstance) {
        socketInstance.on(eventName, cb);
    }
}

export const sendMessage = (eventName, data) => {
    if (socketInstance && socketInstance.connected) {
        socketInstance.emit(eventName, data);
    } else {
        console.error('Socket not connected, cannot send message');
    }
}

export const disconnectSocket = () => {
    if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
    }
}