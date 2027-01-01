const KEY = 'rolliste.connected';

/**
 * Retient, pour cet onglet, que le MJ était connecté : une session absente est alors une session
 * expirée, et non un simple visiteur. Ne contient aucune donnée personnelle.
 */
export const sessionMarker = {
  set: () => sessionStorage.setItem(KEY, 'true'),
  isSet: () => sessionStorage.getItem(KEY) !== null,
  clear: () => sessionStorage.removeItem(KEY),
};
