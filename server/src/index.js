const express = require('express');
const cors = require('cors');
const { requireAuth, requireRole } = require('./auth/middleware');

const donations = require('./routes/donations');
const issue = require('./routes/issue');
const emergency = require('./routes/emergency');
const inventory = require('./routes/inventory');
const exportsR = require('./routes/exports');
const authR = require('./routes/auth');
const usersR = require('./routes/users');

const app = express();
app.use(cors());
app.use(express.json());

// auth routes (public)
app.use('/api/auth', authR);

// protected application routes
app.use('/api/donations', requireAuth, requireRole('staff','admin'), donations);   // PHI write
app.use('/api/issue',     requireAuth, requireRole('staff','admin'), issue);       // issuing stock
app.use('/api/emergency', requireAuth, requireRole('staff','admin'), emergency);
app.use('/api/inventory', requireAuth, inventory);                                 // everyone logged-in can read

// exports: admin only (full data & audit)
app.use('/api/exports', requireAuth, requireRole('admin'), exportsR);

// admin user management
app.use('/api/users', requireAuth, requireRole('admin'), usersR);

app.listen(4000, () => console.log('API on :4000'));
