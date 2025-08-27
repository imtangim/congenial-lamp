const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const expressLayouts = require('express-ejs-layouts');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('layout', 'layout');
app.use(expressLayouts);

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Only allow images
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Database setup
const dbPath = path.join(__dirname, 'chat_app.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database:', dbPath);
  }
});

// Initialize database tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    username TEXT,
    message TEXT,
    message_type TEXT DEFAULT 'text',
    file_path TEXT,
    file_name TEXT,
    room TEXT DEFAULT 'general',
    conversation_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    user1_id INTEGER,
    user2_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user1_id) REFERENCES users(id),
    FOREIGN KEY(user2_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS friend_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_user_id INTEGER,
    to_user_id INTEGER,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(from_user_id) REFERENCES users(id),
    FOREIGN KEY(to_user_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS friendships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user1_id INTEGER,
    user2_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user1_id) REFERENCES users(id),
    FOREIGN KEY(user2_id) REFERENCES users(id)
  )`);

  // Create sample users for testing
  const hashedPassword = bcrypt.hashSync('123456', 10);
  db.run(`INSERT OR IGNORE INTO users (username, email, password) VALUES 
    ('demo', 'demo@example.com', ?),
    ('alice', 'alice@example.com', ?),
    ('bob', 'bob@example.com', ?)`, 
    [hashedPassword, hashedPassword, hashedPassword]
  );
});

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(session({
  secret: 'chat-app-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // Set to true in production with HTTPS
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Authentication middleware
const requireAuth = (req, res, next) => {
  if (req.session.userId) {
    next();
  } else {
    res.redirect('/login');
  }
};

// Routes
app.get('/', requireAuth, (req, res) => {
  res.render('chat', { 
    title: 'Chat',
    user: {
      id: req.session.userId,
      username: req.session.username
    }
  });
});

app.get('/login', (req, res) => {
  if (req.session.userId) {
    res.redirect('/');
  } else {
    res.render('login', { title: 'Login' });
  }
});

app.get('/register', (req, res) => {
  if (req.session.userId) {
    res.redirect('/');
  } else {
    res.render('register', { title: 'Register' });
  }
});

// POST route handlers for form submissions
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.render('login', { 
      title: 'Login', 
      error: 'Username and password are required' 
    });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.render('login', { 
        title: 'Login', 
        error: 'Login failed' 
      });
    }
    
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.render('login', { 
        title: 'Login', 
        error: 'Invalid username or password' 
      });
    }
    
    // Update last seen
    db.run('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
    
    req.session.userId = user.id;
    req.session.username = user.username;
    res.redirect('/');
  });
});

app.post('/register', (req, res) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    return res.render('register', { 
      title: 'Register', 
      error: 'All fields are required' 
    });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  
  db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
    [username, email, hashedPassword], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.render('register', { 
          title: 'Register', 
          error: 'Username or email already exists' 
        });
      }
      return res.render('register', { 
        title: 'Register', 
        error: 'Registration failed' 
      });
    }
    
    req.session.userId = this.lastID;
    req.session.username = username;
    res.redirect('/');
  });
});

// Logout route
app.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
    }
    res.redirect('/login');
  });
});

// Logout API endpoint
app.post('/api/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error destroying session:', err);
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ success: true, message: 'Logged out successfully' });
  });
});

// Authentication endpoints
app.post('/api/register', (req, res) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  
  db.run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 
    [username, email, hashedPassword], function(err) {
    if (err) {
      if (err.message.includes('UNIQUE constraint failed')) {
        return res.status(400).json({ error: 'Username or email already exists' });
      }
      return res.status(500).json({ error: 'Registration failed' });
    }
    
    req.session.userId = this.lastID;
    req.session.username = username;
    res.json({ success: true, redirect: '/' });
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], (err, user) => {
    if (err) {
      return res.status(500).json({ error: 'Login failed' });
    }
    
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }
    
    // Update last seen
    db.run('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
    
    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ success: true, redirect: '/' });
  });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true, redirect: '/login' });
});

// API endpoints
app.get('/api/user', requireAuth, (req, res) => {
  res.json({ 
    id: req.session.userId, 
    username: req.session.username 
  });
});

app.get('/api/users/search', requireAuth, (req, res) => {
  const query = req.query.q || '';
  db.all(`SELECT id, username, last_seen FROM users 
          WHERE username LIKE ? AND id != ? 
          ORDER BY username LIMIT 10`, 
    [`%${query}%`, req.session.userId], (err, users) => {
    if (err) {
      return res.status(500).json({ error: 'Search failed' });
    }
    res.json(users);
  });
});

app.get('/api/messages', requireAuth, (req, res) => {
  const room = req.query.room || 'general';
  const conversationId = req.query.conversationId;
  
  let query, params;
  
  if (conversationId) {
    // Private conversation
    query = `SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT 100`;
    params = [conversationId];
  } else {
    // General room
    query = `SELECT * FROM messages WHERE room = ? ORDER BY created_at DESC LIMIT 50`;
    params = [room];
  }
  
  db.all(query, params, (err, messages) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch messages' });
    }
    
    if (conversationId) {
      res.json(messages);
    } else {
      res.json(messages.reverse());
    }
  });
});

// Get conversations for a user
app.get('/api/conversations', requireAuth, (req, res) => {
  const userId = req.session.userId;
  
  // First check if conversations table exists and has data
  db.all(`SELECT c.*, 
          u1.username as user1_username, u2.username as user2_username,
          (SELECT message FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) as last_message_time
          FROM conversations c
          JOIN users u1 ON c.user1_id = u1.id
          JOIN users u2 ON c.user2_id = u2.id
          WHERE c.user1_id = ? OR c.user2_id = ?
          ORDER BY c.last_message_at DESC`, 
    [userId, userId], (err, conversations) => {
    if (err) {
      console.error('Database error in conversations:', err);
      // If there's an error, return empty array instead of error
      return res.json([]);
    }
    
    // Ensure conversations is always an array
    if (!Array.isArray(conversations)) {
      conversations = [];
    }
    
    // Format conversations to show the other user's name
    const formattedConversations = conversations.map(conv => {
      const otherUserId = conv.user1_id === userId ? conv.user2_id : conv.user1_id;
      const otherUsername = conv.user1_id === userId ? conv.user2_username : conv.user1_username;
      
      return {
        id: conv.id,
        otherUserId,
        otherUsername,
        lastMessage: conv.last_message,
        lastMessageTime: conv.last_message_time,
        createdAt: conv.created_at
      };
    });
    
    res.json(formattedConversations);
  });
});

// Get or create conversation between two users
app.get('/api/conversation/:otherUserId', requireAuth, (req, res) => {
  const userId = req.session.userId;
  const otherUserId = req.params.otherUserId;
  
  if (userId === parseInt(otherUserId)) {
    return res.status(400).json({ error: 'Cannot create conversation with yourself' });
  }
  
  // Check if they are friends first
  db.get(`SELECT * FROM friendships 
          WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)`, 
    [userId, otherUserId, otherUserId, userId], (err, friendship) => {
    if (err) {
      console.error('Database error in friendship check:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!friendship) {
      return res.status(403).json({ error: 'You can only chat with friends. Send a friend request first.' });
    }
    
    // Check if conversation already exists
    db.get(`SELECT * FROM conversations 
            WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)`, 
      [userId, otherUserId, otherUserId, userId], (err, conversation) => {
      if (err) {
        console.error('Database error in conversation creation:', err);
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (conversation) {
        res.json({ conversationId: conversation.id });
      } else {
        // Create new conversation
        const conversationId = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        db.run(`INSERT INTO conversations (id, user1_id, user2_id) VALUES (?, ?, ?)`, 
          [conversationId, userId, otherUserId], function(err) {
          if (err) {
            console.error('Failed to insert conversation:', err);
            return res.status(500).json({ error: 'Failed to create conversation' });
          }
          res.json({ conversationId });
        });
      }
    });
  });
});

// File upload endpoint
app.post('/api/upload', requireAuth, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const fileData = {
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: req.file.path,
    size: req.file.size,
    mimetype: req.file.mimetype
  };
  
  res.json({ 
    success: true, 
    file: fileData 
  });
});

// Friend request endpoints
app.post('/api/friend-request', requireAuth, (req, res) => {
  const fromUserId = req.session.userId;
  const { toUserId } = req.body;
  
  if (!toUserId || fromUserId === parseInt(toUserId)) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }
  
  // Check if request already exists
  db.get(`SELECT * FROM friend_requests 
          WHERE (from_user_id = ? AND to_user_id = ?) OR (from_user_id = ? AND to_user_id = ?)`, 
    [fromUserId, toUserId, toUserId, fromUserId], (err, existingRequest) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (existingRequest) {
      return res.status(400).json({ error: 'Friend request already exists' });
    }
    
    // Check if already friends
    db.get(`SELECT * FROM friendships 
            WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)`, 
      [fromUserId, toUserId, toUserId, fromUserId], (err, friendship) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (friendship) {
        return res.status(400).json({ error: 'Already friends' });
      }
      
      // Create friend request
      db.run(`INSERT INTO friend_requests (from_user_id, to_user_id) VALUES (?, ?)`, 
        [fromUserId, toUserId], function(err) {
        if (err) {
          return res.status(500).json({ error: 'Failed to create friend request' });
        }
        
        // Emit socket event to notify recipient
        const recipientSocket = Array.from(connectedUsers.values()).find(user => user.userId === toUserId);
        if (recipientSocket) {
          io.to(recipientSocket.socketId).emit('friend_request_received', {
            id: this.lastID,
            fromUserId: fromUserId,
            fromUsername: req.session.username
          });
        }
        
        res.json({ success: true, requestId: this.lastID });
      });
    });
  });
});

app.get('/api/friend-requests', requireAuth, (req, res) => {
  const userId = req.session.userId;
  
  db.all(`SELECT fr.*, u.username as fromUsername 
          FROM friend_requests fr
          JOIN users u ON fr.from_user_id = u.id
          WHERE fr.to_user_id = ? AND fr.status = 'pending'
          ORDER BY fr.created_at DESC`, [userId], (err, requests) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch friend requests' });
    }
    
    res.json(requests);
  });
});

app.post('/api/friend-request/:requestId/accept', requireAuth, (req, res) => {
  const userId = req.session.userId;
  const requestId = req.params.requestId;
  
  // Get the friend request
  db.get(`SELECT * FROM friend_requests WHERE id = ? AND to_user_id = ? AND status = 'pending'`, 
    [requestId, userId], (err, request) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    
    if (!request) {
      return res.status(404).json({ error: 'Friend request not found' });
    }
    
    // Create friendship
    db.run(`INSERT INTO friendships (user1_id, user2_id) VALUES (?, ?)`, 
      [request.from_user_id, request.to_user_id], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create friendship' });
      }
      
              // Update friend request status
        db.run(`UPDATE friend_requests SET status = 'accepted' WHERE id = ?`, [requestId], (err) => {
          if (err) {
            console.error('Failed to update friend request status:', err);
          }
          
          // Emit socket event to notify sender
          const senderSocket = Array.from(connectedUsers.values()).find(user => user.userId === request.from_user_id);
          if (senderSocket) {
            io.to(senderSocket.socketId).emit('friend_request_accepted', {
              fromUserId: request.to_user_id,
              fromUsername: req.session.username
            });
          }
          
          res.json({ success: true });
        });
    });
  });
});

app.post('/api/friend-request/:requestId/decline', requireAuth, (req, res) => {
  const userId = req.session.userId;
  const requestId = req.params.requestId;
  
      db.run(`UPDATE friend_requests SET status = 'declined' WHERE id = ? AND to_user_id = ?`, 
      [requestId, userId], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to decline friend request' });
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Friend request not found' });
      }
      
      // Get the request details to notify sender
      db.get(`SELECT from_user_id FROM friend_requests WHERE id = ?`, [requestId], (err, request) => {
        if (!err && request) {
          // Emit socket event to notify sender
          const senderSocket = Array.from(connectedUsers.values()).find(user => user.userId === request.from_user_id);
          if (senderSocket) {
            io.to(senderSocket.socketId).emit('friend_request_declined', {
              fromUserId: userId,
              fromUsername: req.session.username
            });
          }
        }
      });
      
      res.json({ success: true });
    });
});

app.get('/api/friends', requireAuth, (req, res) => {
  const userId = req.session.userId;
  
  db.all(`SELECT u.id, u.username, u.last_seen,
          CASE WHEN u.last_seen > datetime('now', '-5 minutes') THEN 1 ELSE 0 END as isOnline
          FROM friendships f
          JOIN users u ON (f.user1_id = u.id OR f.user2_id = u.id)
          WHERE (f.user1_id = ? OR f.user2_id = ?) AND u.id != ?
          ORDER BY u.username`, [userId, userId, userId], (err, friends) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to fetch friends' });
    }
    
    res.json(friends);
  });
});

// Socket.IO connection handling
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('authenticate', (data) => {
    console.log('Authentication request:', data);
    
    if (data.userId && data.username) {
      socket.userId = data.userId;
      socket.username = data.username;
      socket.room = 'general';
      
      console.log('Socket authenticated:', { userId: socket.userId, username: socket.username, room: socket.room });
      
      connectedUsers.set(socket.userId, {
        socketId: socket.id,
        username: data.username,
        room: socket.room
      });
      
      socket.join(socket.room);
      
      // Broadcast user joined
      socket.to(socket.room).emit('user_joined', {
        username: socket.username,
        message: `${socket.username} joined the chat`
      });
      
      // Send online users list
      io.to(socket.room).emit('online_users', Array.from(connectedUsers.values()));
    } else {
      console.log('Authentication failed - missing userId or username');
    }
  });

  socket.on('send_message', (data) => {
    console.log('Received send_message event:', data);
    console.log('Socket user info:', { userId: socket.userId, username: socket.username, room: socket.room });
    
    if (!socket.userId || !data.message) {
      console.log('Missing userId or message, returning');
      return;
    }
    
    const messageData = {
      user_id: socket.userId,
      username: socket.username,
      message: data.message,
      message_type: 'text',
      room: socket.room || 'general',
      conversation_id: data.conversationId || null,
      created_at: new Date().toISOString()
    };
    
    // Save to database
    db.run(`INSERT INTO messages (user_id, username, message, message_type, room, conversation_id) 
            VALUES (?, ?, ?, ?, ?, ?)`, 
      [messageData.user_id, messageData.username, messageData.message, messageData.message_type, messageData.room, messageData.conversation_id]);
    
    // Update conversation last message time
    if (messageData.conversation_id) {
      db.run(`UPDATE conversations SET last_message_at = ? WHERE id = ?`, 
        [messageData.created_at, messageData.conversation_id]);
    }
    
    // Broadcast message to appropriate room/conversation
    if (messageData.conversation_id) {
      // Private message - emit to specific conversation
      io.to(messageData.conversation_id).emit('new_message', messageData);
    } else {
      // General room message
      io.to(messageData.room).emit('new_message', messageData);
    }
  });

  socket.on('send_image', (data) => {
    console.log('Received send_image event:', data);
    console.log('Socket user info:', { userId: socket.userId, username: socket.username, room: socket.room });
    
    if (!socket.userId || !data.filePath || !data.fileName) {
      console.log('Missing userId, filePath, or fileName, returning');
      return;
    }
    
    const messageData = {
      user_id: socket.userId,
      username: socket.username,
      message: null,
      message_type: 'image',
      file_path: data.filePath,
      file_name: data.fileName,
      room: socket.room || 'general',
      conversation_id: data.conversationId || null,
      created_at: new Date().toISOString()
    };
    
    // Save to database
    db.run(`INSERT INTO messages (user_id, username, message, message_type, file_path, file_name, room, conversation_id) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, 
      [messageData.user_id, messageData.username, messageData.message, messageData.message_type, messageData.file_path, messageData.file_name, messageData.room, messageData.conversation_id]);
    
    // Update conversation last message time
    if (messageData.conversation_id) {
      db.run(`UPDATE conversations SET last_message_at = ? WHERE id = ?`, 
        [messageData.created_at, messageData.conversation_id]);
    }
    
    // Broadcast message to appropriate room/conversation
    if (messageData.conversation_id) {
      // Private message - emit to specific conversation
      io.to(messageData.conversation_id).emit('new_message', messageData);
    } else {
      // General room message
      io.to(messageData.room).emit('new_message', messageData);
    }
  });

  socket.on('join_conversation', (conversationId) => {
    console.log('Join conversation request:', conversationId);
    console.log('Socket user info:', { userId: socket.userId, username: socket.username, currentRoom: socket.room });
    
    if (socket.room) {
      console.log('Leaving current room:', socket.room);
      socket.leave(socket.room);
    }
    
    socket.room = conversationId;
    console.log('Joining conversation room:', conversationId);
    socket.join(conversationId);
    
    if (connectedUsers.has(socket.userId)) {
      connectedUsers.get(socket.userId).room = conversationId;
    }
    
    console.log('Emitting conversation_joined event');
    socket.emit('conversation_joined', conversationId);
  });

  // Handle friend request notifications
  socket.on('friend_request_sent', (data) => {
    // Notify the recipient
    const recipientSocket = Array.from(connectedUsers.values()).find(user => user.userId === data.toUserId);
    if (recipientSocket) {
      io.to(recipientSocket.socketId).emit('friend_request_received', {
        id: data.requestId,
        fromUserId: socket.userId,
        fromUsername: socket.username
      });
    }
  });

  socket.on('friend_request_accepted', (data) => {
    // Notify the sender
    const senderSocket = Array.from(connectedUsers.values()).find(user => user.userId === data.fromUserId);
    if (senderSocket) {
      io.to(senderSocket.socketId).emit('friend_request_accepted', {
        fromUserId: socket.userId,
        fromUsername: socket.username
      });
    }
  });

  socket.on('friend_request_declined', (data) => {
    // Notify the sender
    const senderSocket = Array.from(connectedUsers.values()).find(user => user.userId === data.fromUserId);
    if (senderSocket) {
      io.to(senderSocket.socketId).emit('friend_request_declined', {
        fromUserId: socket.userId,
        fromUsername: socket.username
      });
    }
  });

  // Update user's last seen when they disconnect
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.userId) {
      // Update last seen in database
      db.run(`UPDATE users SET last_seen = datetime('now') WHERE id = ?`, [socket.userId], (err) => {
        if (err) console.error('Error updating last_seen:', err);
      });
      
      connectedUsers.delete(socket.userId);
      
      if (socket.room) {
        socket.to(socket.room).emit('user_left', {
          username: socket.username,
          message: `${socket.username} left the chat`
        });
        
        // Send updated online users list
        io.to(socket.room).emit('online_users', Array.from(connectedUsers.values()));
      }
    }
  });

  socket.on('join_room', (room) => {
    if (socket.room) {
      socket.leave(socket.room);
    }
    socket.room = room;
    socket.join(room);
    
    if (connectedUsers.has(socket.userId)) {
      connectedUsers.get(socket.userId).room = room;
    }
    
    socket.emit('room_joined', room);
  });

  socket.on('typing', (data) => {
    socket.to(socket.room).emit('user_typing', {
      username: socket.username,
      isTyping: data.isTyping
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    if (socket.userId) {
      connectedUsers.delete(socket.userId);
      
      if (socket.room) {
        socket.to(socket.room).emit('user_left', {
          username: socket.username,
          message: `${socket.username} left the chat`
        });
        
        // Send updated online users list
        io.to(socket.room).emit('online_users', Array.from(connectedUsers.values()));
      }
    }
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('Demo credentials: username: demo, password: 123456');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  db.close();
  server.close(() => {
    process.exit(0);
  });
});