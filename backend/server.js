require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { initMemoryStore } = require('./utils/memoryStore');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const registerReminderListener = require('./listeners/reminderListener');

const authRoutes = require('./routes/authRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');

const app = express();

app.use(
  cors({
    origin: '*',
    exposedHeaders: ['X-Cache'],
  })
);
app.use(express.json());
app.use(requestLogger);

// Register EventEmitter listeners once at server startup
registerReminderListener();

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ success: true, message: 'MediSlot API is running.' });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);

// 404 unknown route handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global error handler (must be registered last)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`MediSlot backend server running on http://localhost:${PORT}`);
    });
  })
  .catch(async (err) => {
    if (process.env.ALLOW_MEMORY_FALLBACK === 'true') {
      console.warn(
        `[WARN] MongoDB unavailable (${err.message}). Starting with in-memory demo store (data resets on restart).`
      );
      await initMemoryStore();
      app.listen(PORT, () => {
        console.log(`MediSlot backend server running on http://localhost:${PORT} (in-memory mode)`);
      });
      return;
    }
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  });
