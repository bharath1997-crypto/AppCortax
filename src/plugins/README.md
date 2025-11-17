# Cyberplugins System

**Extensible Plugin Architecture for AppCortex**

## Overview

The cyberplugins system allows you to extend AppCortex functionality without modifying core code. Plugins can add new features, integrate with external services, or customize behavior.

## Plugin Structure

### Base Plugin Class

All plugins must extend `BasePlugin`:

```typescript
import { BasePlugin, PluginMetadata, PluginConfig } from './base.plugin';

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
    // Initialize your plugin here
  }

  async cleanup(): Promise<void> {
    // Cleanup resources here
  }

  async healthCheck(): Promise<{ healthy: boolean; message?: string }> {
    return { healthy: true };
  }
}
```

## Creating a Plugin

1. **Create plugin file** in `src/plugins/` directory
2. **Extend BasePlugin** class
3. **Implement required methods**:
   - `initialize()` - Called when plugin is loaded
   - `cleanup()` - Called when plugin is unloaded
   - `healthCheck()` - Health check for monitoring

4. **Register plugin** in `src/plugins/loader.ts` or via API

## Plugin Examples

See `src/plugins/examples/` for example plugins:
- `analytics.plugin.ts` - Analytics plugin example
- `security.plugin.ts` - Security plugin example

## Plugin API

### Get All Plugins
```bash
GET /api/v1/plugins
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

### Check Plugin Health
```bash
GET /api/v1/plugins/health/all
```

## Health Check Integration

Plugins are automatically included in the health check:
```bash
GET /api/health/detailed
```

Response includes plugin health status:
```json
{
  "success": true,
  "checks": {
    "database": "healthy",
    "redis": "unknown",
    "plugins": {
      "analytics": { "healthy": true },
      "security": { "healthy": true }
    }
  }
}
```

## Best Practices

1. **Idempotent Operations**: Initialize/cleanup should be safe to call multiple times
2. **Error Handling**: Always handle errors gracefully
3. **Logging**: Use logger for important events
4. **Health Checks**: Return accurate health status
5. **Configuration**: Use plugin config for customization

## Plugin Lifecycle

```
1. Plugin Created
2. Plugin Registered (registerPlugin)
3. Plugin Initialized (initialize)
4. Plugin Running (healthCheck)
5. Plugin Cleanup (cleanup)
6. Plugin Unloaded
```

## Future Enhancements

- Dynamic plugin loading from directory
- Plugin configuration via API
- Plugin dependencies
- Plugin versioning
- Plugin marketplace

