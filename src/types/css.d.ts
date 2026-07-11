// Déclarations pour les imports CSS (web uniquement — Expo Router web)
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
declare module '*.css';
