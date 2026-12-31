/** Couleurs de la maquette, nommées par leur rôle à l'écran. */
export interface Colors {
  background: string;
  text: string;
  error: string;
  primary: string;
  primaryBorder: string;
  primaryText: string;
}

export const darkColors: Colors = {
  background: '#1A1216',
  text: '#F0E6EC',
  error: '#F07A7A',
  primary: '#43195A',
  primaryBorder: '#C9A55C',
  primaryText: '#F6EAD0',
};

export const lightColors: Colors = {
  background: '#F4ECD8',
  text: '#241A26',
  error: '#B0302E',
  primary: '#6E2382',
  primaryBorder: '#7E5A1A',
  primaryText: '#FBF3E0',
};
