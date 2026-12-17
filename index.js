// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. Handlers are registered BEFORE connect(); the
// logic lives in src/ (cloud client, generator device, scenes, widget).
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { ACTIONS } from './src/actions.js';
import {
  clientFor,
  createPoller,
  discoverDevices,
  refreshGenerators,
} from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

async function publishDiscovery() {
  const devices = await discoverDevices(gladys, clientFor(config));
  await gladys.publishDiscoveredDevices(devices);
  refreshWidgets(gladys);
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered generators');
  await publishDiscovery();
});

const pollDevice = createPoller();
gladys.onPoll(async (device) => {
  if (await pollDevice(gladys, device, config)) {
    refreshWidgets(gladys);
  }
});

for (const [actionKey, handler] of Object.entries(ACTIONS)) {
  gladys.onAction(actionKey, () => handler(gladys, { config }));
}

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, config }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await initialize();
});

// Discover the generators and report the connection status. Without a cookie
// there is nothing to read: say so instead of failing.
async function initialize() {
  if (!config.session_cookie) {
    await gladys.setConnectionStatus(false, {
      en: 'Paste your MobileLink session cookie in the configuration.',
      fr: 'Collez votre cookie de session MobileLink dans la configuration.',
      de: 'Fügen Sie Ihr MobileLink-Session-Cookie in der Konfiguration ein.',
      es: 'Pegue su cookie de sesión de MobileLink en la configuración.',
    });
    return;
  }
  try {
    await publishDiscovery();
    await refreshGenerators(gladys, clientFor(config)).catch((err) =>
      logger.warn(`First read failed: ${err.message}`),
    );
    await gladys.setConnectionStatus(true);
  } catch (err) {
    logger.error('Generac initialization failed', err.message);
    await gladys
      .setConnectionStatus(false, {
        en: 'Could not read MobileLink: the session cookie may have expired.',
        fr: 'Lecture de MobileLink impossible : le cookie de session a peut-être expiré.',
        de: 'MobileLink nicht lesbar: das Session-Cookie ist evtl. abgelaufen.',
        es: 'No se puede leer MobileLink: la cookie de sesión puede haber caducado.',
      })
      .catch(() => {});
  }
}

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await initialize();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Generac MobileLink integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
