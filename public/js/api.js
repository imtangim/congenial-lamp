// API service for making HTTP requests
class ApiService {
    // Generic request method
    static async request(url, options = {}) {
        try {
            const defaultOptions = {
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                }
            };
            
            console.log('API request to:', url);
            const response = await fetch(url, { ...defaultOptions, ...options });
            
            if (response.redirected && response.url.includes('/login')) {
                console.log('Redirected to login, but not redirecting automatically');
                return null;
            }
            
            if (!response.ok) {
                const error = await response.json().catch(() => ({ error: 'Network error' }));
                throw new Error(error.error || `HTTP ${response.status}`);
            }
            
            const result = await response.json();
            console.log('API response:', result);
            return result;
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }
    
    // Get current user
    static async getCurrentUser() {
        return this.request(CONFIG.API.USER);
    }
    
    // Logout user
    static async logout() {
        return this.request(CONFIG.API.LOGOUT, { method: 'POST' });
    }
    
    // Get user conversations
    static async getConversations() {
        return this.request(CONFIG.API.CONVERSATIONS);
    }
    
    // Get messages for a conversation
    static async getMessages(conversationId) {
        const params = new URLSearchParams({ conversationId });
        return this.request(`${CONFIG.API.MESSAGES}?${params}`);
    }
    
    // Get or create conversation with user
    static async getConversation(otherUserId) {
        return this.request(`${CONFIG.API.CONVERSATION}/${otherUserId}`);
    }
    
    // Upload image
    static async uploadImage(file) {
        const formData = new FormData();
        formData.append('image', file);
        
        return this.request(CONFIG.API.UPLOAD, {
            method: 'POST',
            body: formData,
            headers: {} // Let browser set Content-Type for FormData
        });
    }
    
    // Search users
    static async searchUsers(query) {
        console.log('API: Searching users with query:', query);
        const params = new URLSearchParams({ q: query });
        const url = `${CONFIG.API.USERS_SEARCH}?${params}`;
        console.log('API: Making request to:', url);
        const result = await this.request(url);
        console.log('API: Search result:', result);
        return result;
    }
    
    // Get friends list
    static async getFriends() {
        return this.request(CONFIG.API.FRIENDS);
    }
    
    // Get friend requests
    static async getFriendRequests() {
        return this.request(CONFIG.API.FRIEND_REQUESTS);
    }
    
    // Send friend request
    static async sendFriendRequest(toUserId) {
        return this.request(CONFIG.API.FRIEND_REQUEST, {
            method: 'POST',
            body: JSON.stringify({ toUserId })
        });
    }
    
    // Accept friend request
    static async acceptFriendRequest(requestId) {
        return this.request(`${CONFIG.API.FRIEND_REQUEST}/${requestId}/accept`, {
            method: 'POST'
        });
    }
    
    // Decline friend request
    static async declineFriendRequest(requestId) {
        return this.request(`${CONFIG.API.FRIEND_REQUEST}/${requestId}/decline`, {
            method: 'POST'
        });
    }
}
