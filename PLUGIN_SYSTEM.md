# Cyberplugins System - Complete Guide

**Extensible Plugin Architecture for AppCortex**

_Last updated: 2025-11-17_

---

## 🎯 Overview

The cyberplugins system allows you to extend AppCortex functionality without modifying core code. Plugins can add new features, integrate with external services, or customize behavior.

---

## 📁 Plugin System Structure

```
src/plugins/
├── base.plugin.ts          # Base plugin interface
├── plugin.manager.ts      # Plugin manager (singleton)
├── loader.ts              # Plugin loader
├── index.ts               # Exports
├── README.md              # Plugin documentation
└── examples/              # Example plugins
    ├── analytics.plugin.ts
    ├── security.plugin.ts
    └── index.ts
```

---

## 🚀 Quick Start

### 1. Create a Plugin

Create a new file `src/plugins/my-plugin.ts`:

```typescript
import { BasePlugin, PluginMetadata, PluginConfig } from './base.plugin';
import { logger } from '../utils/logger';

export class MyPlugin extends BasePlugin {
  constructor(config: PluginConfig = {}) {
    const metadata: PluginMetadata = {
      name: 'my-plugin',
      version: '1.0.0',
      description: 'My custom plugin',
      author: 'Your Name',
      enabled: true,
    };
    
    super(metadata, config);
  }

  async initialize(): Promise<void> {
    logger.info('My plugin initializing...');
    // Your initialization code
  }

  async cleanup(): Promise<void> {
    logger.info('My plugin cleaning up...');
    // Your cleanup code
  }

  async healthCheck(): Promise<{ healthy: boolean; message?: string }> {
    return { healthy: true, message: 'Plugin is healthy' };
  }
}
```

### 2. Register Plugin

Add to `src/plugins/loader.ts`:

```typescript
import { MyPlugin } from './my-plugin';

// In loadPlugins function:
pluginsToLoad.push(new MyPlugin({ enabled: true }));
```

### 3. Use Plugin

Plugins are automatically loaded and initialized on server start.

---

## 📡 Plugin API Endpoints

### Get All Plugins
```bash
GET /api/v1/plugins
```

**Response:**
```json
{
  "success": true,
  "data": {
    "plugins": [
      {
        "name": "analytics",
        "version": "1.0.0",
        "description": "Analytics plugin",
        "author": "AppCortex Team",
        "enabled": true,
        "status": "initialized"
      }
    ],
    "stats": {
      "total": 2,
      "initialized": 2,
      "enabled": 2,
      "disabled": 0
    }
  }
}
```

### Get Plugin by Name
```bash
GET /api/v1/plugins/:name
```

### Initialize Plugin
```bash
POST /api/v1/plugins/:name/initialize
```

### Unload Plugin
```bash
POST /api/v1/plugins/:name/unload
```

### Check All Plugins Health
```bash
GET /api/v1/plugins/health/all
```

---

## 🏥 Health Check Integration

Plugins are automatically included in the health check:

```bash
GET /api/health/detailed
```

**Response includes plugin health:**
```json
{
  "success": true,
  "checks": {
    "database": "healthy",
    "redis": "unknown",
    "plugins": {
      "analytics": {
        "healthy": true,
        "message": "Analytics plugin is healthy"
      },
      "security": {
        "healthy": true,
        "message": "Security plugin is healthy"
      }
    }
  },
  "timestamp": "2025-11-17T10:00:00.000Z",
  "version": "1.0.0",
  "environment": "development"
}
```

---

## 🔧 Plugin Interface

### BasePlugin Class

All plugins must extend `BasePlugin` and implement:

- `initialize()` - Called when plugin is loaded
- `cleanup()` - Called when plugin is unloaded  
- `healthCheck()` - Health check for monitoring

### Plugin Metadata

```typescript
interface PluginMetadata {
  name: string;           // Unique plugin name
  version: string;        // Plugin version
  description: string;    // Plugin description
  author: string;         // Plugin author
  enabled: boolean;       // Enable/disable plugin
}
```

### Plugin Configuration

Plugins can accept configuration via constructor:

```typescript
const plugin = new MyPlugin({
  enabled: true,
  apiKey: 'your-api-key',
  customSetting: 'value',
});
```

---

## 📝 Example Plugins

### Analytics Plugin

Located in `src/plugins/examples/analytics.plugin.ts`:

- Generates insights for app data
- Integrates with analytics services
- Provides custom methods for data analysis

### Security Plugin

Located in `src/plugins/examples/security.plugin.ts`:

- Security monitoring
- Threat detection
- Rate limiting enhancements

---

## 🎯 Best Practices

1. **Idempotent Operations**: Initialize/cleanup should be safe to call multiple times
2. **Error Handling**: Always handle errors gracefully
3. **Logging**: Use logger for important events
4. **Health Checks**: Return accurate health status
5. **Configuration**: Use plugin config for customization
6. **Documentation**: Document your plugin's functionality

---

## 🔄 Plugin Lifecycle

```
1. Plugin Created (constructor)
   ↓
2. Plugin Registered (registerPlugin)
   ↓
3. Plugin Initialized (initialize)
   ↓
4. Plugin Running (healthCheck)
   ↓
5. Plugin Cleanup (cleanup)
   ↓
6. Plugin Unloaded
```

---

## 🚀 Future Enhancements

- [ ] Dynamic plugin loading from directory
- [ ] Plugin configuration via API
- [ ] Plugin dependencies
- [ ] Plugin versioning
- [ ] Plugin marketplace
- [ ] Plugin hot-reloading
- [ ] Plugin permissions/security

---

## 📚 Related Documentation

- **Plugin Base Class**: `src/plugins/base.plugin.ts`
- **Plugin Manager**: `src/plugins/plugin.manager.ts`
- **Plugin Loader**: `src/plugins/loader.ts`
- **Plugin Routes**: `src/routes/plugins.routes.ts`
- **Health Check**: `src/routes/health.routes.ts`

---

## ✅ Testing

### Test Health Check

```bash
# Simple ping
curl http://localhost:5000/api/health/ping

# Detailed health (includes plugins)
curl http://localhost:5000/api/health/detailed

# Plugin health
curl http://localhost:5000/api/v1/plugins/health/all
```

### Test Plugin API

```bash
# List all plugins
curl http://localhost:5000/api/v1/plugins

# Get specific plugin
curl http://localhost:5000/api/v1/plugins/analytics

# Initialize plugin
curl -X POST http://localhost:5000/api/v1/plugins/analytics/initialize

# Unload plugin
curl -X POST http://localhost:5000/api/v1/plugins/analytics/unload
```

---

**The plugin system is ready to use! Create your own cyberplugins to extend AppCortex functionality.**

