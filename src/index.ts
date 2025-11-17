import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { config } from './config';
import routes from './routes';
import { errorHandler, notFoundHandler, apiLimiter } from './middleware';
import { logger } from './utils/logger';
import { logRequest } from './utils/logger';
import { loadPlugins, initializePlugins, cleanupPlugins } from './plugins/loader';

const app: Express = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
}));

// CORS
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
}));

// Compression
app.use(compression());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const startTime = Date.now();
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;
    logRequest(req.method, req.path, res.statusCode, responseTime, req.ip);
  });
  next();
});

// Rate limiting
app.use('/api', apiLimiter);

// Routes
app.use('/api', routes);

// Health check at root
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'AppCortex Backend API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// Initialize plugins before starting server
async function startServer() {
  try {
    // Load and initialize plugins
    await loadPlugins();
    await initializePlugins();
    
    // Start server
    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port}`, {
        environment: config.nodeEnv,
        port: config.port,
      });
    });

    // Graceful shutdown
    const shutdown = async () => {
      logger.info('Shutdown signal received, shutting down gracefully');
      
      // Cleanup plugins
      await cleanupPlugins();
      
      // Close server
      server.close(() => {
        logger.info('Process terminated');
        process.exit(0);
      });
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (error) {
    logger.error('Failed to start server', {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}

// Start the server
startServer();

export default app;


