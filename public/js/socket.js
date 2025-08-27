// Socket.IO service for real-time communication
class SocketService {
    constructor() {
        this.socket = null;
        this.eventHandlers = new Map();
        this.isConnected = false;
    }
    
    // Connect to Socket.IO server
    connect() {
        this.socket = io();
        this.setupEventHandlers();
        
        this.socket.on('connect', () => {
            console.log('Connected to Socket.IO server');
            this.isConnected = true;
        });
        
        this.socket.on('disconnect', () => {
            console.log('Disconnected from Socket.IO server');
            this.isConnected = false;
        });
    }
    
    // Authenticate socket
    authenticate(userId, username) {
        if (this.socket && this.isConnected) {
            console.log('Authenticating socket with:', { userId, username });
            this.socket.emit(CONFIG.SOCKET_EVENTS.AUTHENTICATE, { userId, username });
        } else {
            console.error('Cannot authenticate - socket not connected');
        }
    }
    
    // Setup event handlers
    setupEventHandlers() {
        this.socket.on(CONFIG.SOCKET_EVENTS.NEW_MESSAGE, (data) => {
            console.log('Received new message:', data);
            this.triggerEvent('new_message', data);
        });
        
        this.socket.on(CONFIG.SOCKET_EVENTS.CONVERSATION_JOINED, (data) => {
            console.log('Conversation joined:', data);
            this.triggerEvent('conversation_joined', data);
        });
        
        this.socket.on(CONFIG.SOCKET_EVENTS.USER_TYPING, (data) => {
            console.log('User typing:', data);
            this.triggerEvent('user_typing', data);
        });
        
        this.socket.on(CONFIG.SOCKET_EVENTS.FRIEND_REQUEST_RECEIVED, (data) => {
            console.log('Friend request received:', data);
            this.triggerEvent('friend_request_received', data);
        });
        
        this.socket.on(CONFIG.SOCKET_EVENTS.FRIEND_REQUEST_ACCEPTED, (data) => {
            console.log('Friend request accepted:', data);
            this.triggerEvent('friend_request_accepted', data);
        });
        
        this.socket.on(CONFIG.SOCKET_EVENTS.FRIEND_REQUEST_DECLINED, (data) => {
            console.log('Friend request declined:', data);
            this.triggerEvent('friend_request_declined', data);
        });
    }
    
    // Register event handler
    on(event, handler) {
        if (!this.eventHandlers.has(event)) {
            this.eventHandlers.set(event, []);
        }
        this.eventHandlers.get(event).push(handler);
    }
    
    // Trigger event handlers
    triggerEvent(event, data) {
        const handlers = this.eventHandlers.get(event);
        if (handlers) {
            handlers.forEach(handler => handler(data));
        }
    }
    
    // Emit event to server
    emit(event, data) {
        if (this.socket && this.isConnected) {
            this.socket.emit(event, data);
        }
    }
    
    // Join conversation room
    joinConversation(conversationId) {
        console.log('Joining conversation:', conversationId);
        this.emit(CONFIG.SOCKET_EVENTS.JOIN_CONVERSATION, conversationId);
    }
    
    // Send message
    sendMessage(conversationId, message) {
        console.log('Sending message:', { conversationId, message });
        this.emit(CONFIG.SOCKET_EVENTS.SEND_MESSAGE, {
            conversationId,
            message
        });
    }
    
    // Send image
    sendImage(conversationId, imageData) {
        console.log('Sending image:', { conversationId, imageData });
        this.emit(CONFIG.SOCKET_EVENTS.SEND_IMAGE, {
            conversationId,
            filePath: imageData.filePath,
            fileName: imageData.fileName
        });
    }
    
    // Send typing indicator
    sendTyping(conversationId, isTyping) {
        this.emit(CONFIG.SOCKET_EVENTS.TYPING, {
            conversationId,
            isTyping
        });
    }
    
    // Disconnect
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}
