# 🚀 Smart Chat Application - Modular Architecture

A modern, responsive chat application with friend requests, real-time messaging, and image sharing capabilities.

## ✨ Features

- **🔐 User Authentication** - Secure login/logout system
- **👥 Friend Management** - Send/accept friend requests before chatting
- **💬 Real-time Chat** - Instant messaging with Socket.IO
- **🖼️ Image Sharing** - Upload and share images in conversations
- **📱 Responsive Design** - Works perfectly on mobile and desktop
- **🟢 Status Indicators** - See who's online/offline
- **🔍 User Search** - Find and connect with other users
- **📨 Tabbed Interface** - Separate tabs for chats, friends, and requests

## 🏗️ Architecture Overview

The application is built with a **modular architecture** for better maintainability and understanding:

```
chat_app/
├── 📁 public/
│   ├── 📄 chat.html          # Main UI (HTML + CSS only)
│   └── 📁 js/                # JavaScript modules
│       ├── 📄 config.js      # Configuration & constants
│       ├── 📄 utils.js       # Utility functions
│       ├── 📄 api.js         # API service layer
│       ├── 📄 socket.js      # Socket.IO service
│       ├── 📄 ui-manager.js  # UI state management
│       ├── 📄 app.js         # Main application logic
│       └── 📄 main.js        # Application entry point
├── 📄 server.js              # Backend server (Express + Socket.IO)
├── 📄 package.json           # Dependencies
└── 📁 uploads/               # Image storage
```

## 🔧 Module Breakdown

### 1. **config.js** - Configuration Module
- API endpoints
- Socket.IO event names
- UI constants
- Status indicators

### 2. **utils.js** - Utility Functions
- HTML escaping (XSS prevention)
- Time formatting
- DOM manipulation helpers
- Mobile detection
- Notification system

### 3. **api.js** - API Service Layer
- HTTP request handling
- Authentication management
- All backend API calls
- Error handling

### 4. **socket.js** - Real-time Communication
- Socket.IO connection management
- Event handling
- Message broadcasting
- Connection status tracking

### 5. **ui-manager.js** - UI State Management
- DOM element references
- UI state management
- Tab switching
- Mobile sidebar handling
- Message display

### 6. **app.js** - Main Application Logic
- Application initialization
- Data management
- Event coordination
- Business logic

### 7. **main.js** - Entry Point
- Application startup
- Global function exports
- Error handling

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation
```bash
# Clone the repository
git clone <repository-url>
cd chat_app

# Install dependencies
npm install

# Start the server
npm start
```

### Demo Credentials
- **Username:** `demo`
- **Password:** `123456`

## 🔌 API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/register` - User registration
- `POST /api/logout` - User logout
- `GET /api/user` - Get current user

### Chat & Messaging
- `GET /api/conversations` - Get user conversations
- `GET /api/messages` - Get conversation messages
- `GET /api/conversation/:id` - Create/join conversation
- `POST /api/upload` - Upload images

### Friend System
- `GET /api/friends` - Get friends list
- `GET /api/friend-requests` - Get pending requests
- `POST /api/friend-request` - Send friend request
- `POST /api/friend-request/:id/accept` - Accept request
- `POST /api/friend-request/:id/decline` - Decline request

### User Management
- `GET /api/users/search` - Search for users

## 🔄 Data Flow

1. **User Authentication** → Load user data
2. **Initialize Services** → Setup Socket.IO and API
3. **Load Data** → Conversations, friends, requests
4. **Setup Event Listeners** → Handle user interactions
5. **Real-time Updates** → Socket.IO events for live updates

## 📱 Mobile Responsiveness

- **Collapsible Sidebar** - Swipe-friendly mobile interface
- **Touch Optimized** - Large buttons and touch targets
- **Responsive Layout** - Adapts to all screen sizes
- **Overlay System** - Dark background when sidebar is open

## 🎨 UI Components

### Status Indicators
- 🟢 **Green Dot** - Online (active in last 5 minutes)
- 🔴 **Red Dot** - Offline
- 🟡 **Yellow Dot** - Pending friend request

### Message Types
- **Text Messages** - Standard chat messages
- **Image Messages** - Clickable image previews
- **System Messages** - Friend requests, status updates

### Tab System
- **💬 Chats** - Active conversations
- **👥 Friends** - Accepted friends with status
- **📨 Requests** - Pending friend requests

## 🔒 Security Features

- **Session Management** - Secure user sessions
- **Input Validation** - XSS prevention
- **File Upload Security** - Image-only uploads with size limits
- **Friend-Only Chat** - Conversations only between accepted friends

## 🛠️ Development

### Code Structure Benefits
- **Modularity** - Easy to understand and maintain
- **Separation of Concerns** - Each module has a specific responsibility
- **Reusability** - Utility functions can be reused
- **Testability** - Individual modules can be tested separately
- **Scalability** - Easy to add new features

### Adding New Features
1. **Configuration** - Add constants to `config.js`
2. **Utilities** - Add helper functions to `utils.js`
3. **API** - Add endpoints to `api.js`
4. **UI** - Update `ui-manager.js` for new UI elements
5. **Logic** - Implement business logic in `app.js`
6. **Integration** - Connect everything in `main.js`

## 🐛 Troubleshooting

### Common Issues
1. **Module Import Errors** - Ensure all files use ES6 module syntax
2. **Socket Connection** - Check if Socket.IO server is running
3. **Image Uploads** - Verify uploads directory exists and is writable
4. **Database Errors** - Check SQLite database file permissions

### Debug Mode
The application exposes a global `chatApp` object for debugging:
```javascript
// In browser console
console.log(window.chatApp);
```

## 📈 Performance Features

- **Debounced Search** - Prevents excessive API calls
- **Lazy Loading** - Messages loaded on demand
- **Efficient DOM Updates** - Minimal re-rendering
- **Image Optimization** - Compressed image uploads

## 🔮 Future Enhancements

- **Group Chats** - Multi-user conversations
- **File Sharing** - Support for documents and other files
- **Push Notifications** - Browser and mobile notifications
- **Message Encryption** - End-to-end encryption
- **Voice/Video Calls** - Real-time communication
- **Message Reactions** - Like, love, laugh reactions

## 📄 License

This project is licensed under the ISC License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

---

**Built with ❤️ using Node.js, Express, Socket.IO, and modern JavaScript**

## Database Access

### Database Location
The SQLite database file is created as `chat_app.db` in your project root directory.

### How to Access the Database

#### Method 1: SQLite Command Line Tool
1. **Install SQLite CLI** (if not already installed):
   - Windows: Download from https://sqlite.org/download.html
   - macOS: `brew install sqlite` 
   - Linux: `sudo apt-get install sqlite3`

2. **Access the database**:
   ```bash
   sqlite3 chat_app.db
   ```

3. **Useful SQLite commands**:
   ```sql
   -- List all tables
   .tables
   
   -- View table structure
   .schema users
   .schema messages
   
   -- View all users
   SELECT * FROM users;
   
   -- View recent messages
   SELECT * FROM messages ORDER BY created_at DESC LIMIT 10;
   
   -- Count total messages
   SELECT COUNT(*) FROM messages;
   
   -- Exit SQLite
   .exit
   ```

#### Method 2: Database Browser (GUI)
1. **Download DB Browser for SQLite**: https://sqlitebrowser.org/
2. **Open the `chat_app.db` file** in the browser
3. **Browse data visually** with a user-friendly interface

#### Method 3: Node.js Script for Database Management
Create a file called `db_manager.js`:

```javascript
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'chat_app.db');
const db = new sqlite3.Database(dbPath);

// Function to display all users
function showUsers() {
    console.log('\n=== USERS ===');
    db.all('SELECT id, username, email, created_at, last_seen FROM users', (err, rows) => {
        if (err) {
            console.error(err);
            return;
        }
        console.table(rows);
    });
}

// Function to display recent messages
function showRecentMessages(limit = 10) {
    console.log(`\n=== RECENT ${limit} MESSAGES ===`);
    db.all(`SELECT id, username, message, room, created_at FROM messages 
            ORDER BY created_at DESC LIMIT ?`, [limit], (err, rows) => {
        if (err) {
            console.error(err);
            return;
        }
        console.table(rows);
    });
}

// Function to get database statistics
function showStats() {
    console.log('\n=== DATABASE STATISTICS ===');
    
    db.get('SELECT COUNT(*) as user_count FROM users', (err, row) => {
        if (err) console.error(err);
        else console.log(`Total Users: ${row.user_count}`);
    });
    
    db.get('SELECT COUNT(*) as message_count FROM messages', (err, row) => {
        if (err) console.error(err);
        else console.log(`Total Messages: ${row.message_count}`);
    });
    
    db.get(`SELECT COUNT(*) as active_users FROM users 
            WHERE datetime(last_seen) > datetime('now', '-1 day')`, (err, row) => {
        if (err) console.error(err);
        else console.log(`Active Users (last 24h): ${row.active_users}`);
        
        // Close database connection
        db.close();
    });
}

// Run all functions
console.log('Chat App Database Manager');
console.log('========================');

showUsers();
setTimeout(() => showRecentMessages(), 100);
setTimeout(() => showStats(), 200);
```

Run with: `node db_manager.js`

#### Method 4: Web-based Database Admin (Optional)
You can add a simple admin route to your server:

```javascript
// Add this route to server.js (for development only!)
app.get('/admin/db', (req, res) => {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
        return res.status(404).send('Not found');
    }
    
    const queries = {
        users: 'SELECT id, username, email, created_at, last_seen FROM users',
        messages: 'SELECT id, username, message, room, created_at FROM messages ORDER BY created_at DESC LIMIT 50'
    };
    
    const results = {};
    let completed = 0;
    
    Object.keys(queries).forEach(key => {
        db.all(queries[key], (err, rows) => {
            if (!err) results[key] = rows;
            completed++;
            
            if (completed === Object.keys(queries).length) {
                res.json(results);
            }
        });
    });
});
```

### Database Schema Details

The database contains two main tables:

#### Users Table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### Messages Table  
```sql
CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    username TEXT,
    message TEXT NOT NULL,
    room TEXT DEFAULT 'general',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
```

### Users Table
- `id`: Primary key
- `username`: Unique username
- `email`: User email
- `password`: Hashed password
- `created_at`: Registration timestamp
- `last_seen`: Last activity timestamp

### Messages Table
- `id`: Primary key
- `user_id`: Foreign key to users table
- `username`: Username (for quick access)
- `message`: Message content
- `room`: Chat room (default: 'general')
- `created_at`: Message timestamp

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - User login
- `POST /api/logout` - User logout

### User Management
- `GET /api/user` - Get current user info
- `GET /api/users/search?q=query` - Search users

### Messages
- `GET /api/messages?room=roomname` - Get message history

## Socket Events

### Client to Server
- `authenticate` - Authenticate user connection
- `send_message` - Send a chat message
- `join_room` - Join a chat room
- `typing` - Typing indicator

### Server to Client
- `new_message` - New message received
- `user_joined` - User joined notification
- `user_left` - User left notification
- `online_users` - Update online users list
- `user_typing` - Typing indicator
- `room_joined` - Room join confirmation

## Security Features

- Password hashing with bcryptjs
- Session-based authentication
- Input sanitization and validation
- CSRF protection through session management
- SQL injection prevention using parameterized queries

## Customization

You can extend this application by:
- Adding private messaging between users
- Implementing file/image sharing
- Adding emoji support
- Creating multiple chat rooms
- Adding user profiles and avatars
- Implementing message reactions
- Adding push notifications

## Production Considerations

For production deployment:
1. Use a persistent database (PostgreSQL, MySQL)
2. Implement Redis for session storage
3. Add environment variables for configuration
4. Set up HTTPS
5. Implement rate limiting
6. Add logging and monitoring
7. Use a process manager like PM2

## License

This project is open source and available under the MIT License.