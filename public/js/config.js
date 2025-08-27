// Configuration module for the chat application
const CONFIG = {
    // API endpoints
    API: {
        USER: '/api/user',
        LOGOUT: '/api/logout',
        CONVERSATIONS: '/api/conversations',
        MESSAGES: '/api/messages',
        CONVERSATION: '/api/conversation',
        UPLOAD: '/api/upload',
        USERS_SEARCH: '/api/users/search',
        FRIENDS: '/api/friends',
        FRIEND_REQUESTS: '/api/friend-requests',
        FRIEND_REQUEST: '/api/friend-request'
    },
    
    // Socket events
    SOCKET_EVENTS: {
        AUTHENTICATE: 'authenticate',
        NEW_MESSAGE: 'new_message',
        SEND_MESSAGE: 'send_message',
        SEND_IMAGE: 'send_image',
        JOIN_CONVERSATION: 'join_conversation',
        CONVERSATION_JOINED: 'conversation_joined',
        TYPING: 'typing',
        USER_TYPING: 'user_typing',
        FRIEND_REQUEST_SENT: 'friend_request_sent',
        FRIEND_REQUEST_RECEIVED: 'friend_request_received',
        FRIEND_REQUEST_ACCEPTED: 'friend_request_accepted',
        FRIEND_REQUEST_DECLINED: 'friend_request_declined'
    },
    
    // UI constants
    UI: {
        MOBILE_BREAKPOINT: 768,
        TYPING_TIMEOUT: 1000,
        MAX_MESSAGE_LENGTH: 1000,
        MAX_IMAGE_SIZE: 5 * 1024 * 1024, // 5MB
        MESSAGE_SCROLL_DELAY: 100
    },
    
    // Status indicators
    STATUS: {
        ONLINE: 'online',
        OFFLINE: 'offline',
        PENDING: 'pending'
    }
};
