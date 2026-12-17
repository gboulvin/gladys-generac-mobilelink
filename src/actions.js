// Manifest actions (buttons of the Configuration screen), keyed by action key.
import { clientFor } from './devices/index.js';
import { fetchGenerators, GeneracAuthError } from './generac.js';

export const ACTIONS = {
  async test_connection(gladys, { config }) {
    try {
      const generators = await fetchGenerators(clientFor(config));
      return {
        en: `Connected: ${generators.length} generator(s) found.`,
        fr: `Connecté : ${generators.length} générateur(s) trouvé(s).`,
        de: `Verbunden: ${generators.length} Generator(en) gefunden.`,
        es: `Conectado: ${generators.length} generador(es) encontrado(s).`,
      };
    } catch (err) {
      if (err instanceof GeneracAuthError) {
        return {
          en: 'The session cookie is missing or expired: paste a fresh one.',
          fr: 'Le cookie de session est absent ou expiré : collez-en un nouveau.',
          de: 'Das Session-Cookie fehlt oder ist abgelaufen: fügen Sie ein neues ein.',
          es: 'La cookie de sesión falta o ha caducado: pegue una nueva.',
        };
      }
      throw err;
    }
  },
};
