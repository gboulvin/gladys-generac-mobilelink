// Dashboard widget: one status row per generator, plus a refresh button.
import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { ALERT, STATUS } from './generac.js';
import { clientFor, getSnapshots, refreshGenerators } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const GENERATORS_WIDGET = 'generators_status';
const ACTIONS = { REFRESH: 'refresh' };

const L = (en, fr, de, es) => ({ en, fr, de, es });

const STATUS_LABELS = {
  [STATUS.READY]: L('Ready', 'Prêt', 'Bereit', 'Listo'),
  [STATUS.RUNNING]: L('Running', 'En marche', 'Läuft', 'En marcha'),
  [STATUS.EXERCISING]: L('Exercising', 'Test en cours', 'Testlauf', 'En prueba'),
  [STATUS.WARNING]: L('Warning', 'Alerte', 'Warnung', 'Advertencia'),
  [STATUS.STOPPED]: L('Stopped', 'Arrêté', 'Gestoppt', 'Detenido'),
  [STATUS.COMMUNICATION_ISSUE]: L('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
  [STATUS.UNKNOWN]: L('Unknown', 'Inconnu', 'Unbekannt', 'Desconocido'),
};

export function colorOf(generator) {
  if (generator.alert === ALERT.WARNING || generator.status === STATUS.COMMUNICATION_ISSUE) {
    return WIDGET_COLORS.DANGER;
  }
  if (generator.alert === ALERT.MAINTENANCE) return WIDGET_COLORS.WARNING;
  if (generator.running) return WIDGET_COLORS.PRIMARY;
  return WIDGET_COLORS.SUCCESS;
}

export const WIDGETS = {
  [GENERATORS_WIDGET]: {
    async get() {
      logger.debug(`onWidgetGet <- ${GENERATORS_WIDGET}`);
      const generators = getSnapshots();
      const components = [];
      if (generators.length === 0) {
        components.push({
          type: 'text',
          text: L(
            'No generator yet: configure the session cookie, then add your generators.',
            'Aucun générateur : renseignez le cookie de session, puis ajoutez vos générateurs.',
            'Noch kein Generator: Session-Cookie eintragen, dann Generatoren hinzufügen.',
            'Aún no hay generador: configure la cookie de sesión y añada sus generadores.',
          ),
        });
      } else {
        components.push({
          type: 'status',
          items: generators.slice(0, 10).map((generator) => ({
            label: generator.name,
            icon: 'zap',
            value: STATUS_LABELS[generator.status] ?? STATUS_LABELS[STATUS.UNKNOWN],
            color: colorOf(generator),
          })),
        });
      }
      components.push({
        type: 'button',
        label: L('Refresh', 'Rafraîchir', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH, params: {} },
      });
      // The snapshots move with every poll: a short TTL, and the core drops
      // the cache after the button anyway.
      return { ttl_seconds: 120, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${GENERATORS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const generators = await refreshGenerators(gladys, clientFor(config));
        return L(
          `${generators.length} generator(s) refreshed.`,
          `${generators.length} générateur(s) rafraîchi(s).`,
          `${generators.length} Generator(en) aktualisiert.`,
          `${generators.length} generador(es) actualizado(s).`,
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Nudge the core to re-pull the widgets now (fire-and-forget). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
