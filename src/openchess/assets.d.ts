// Impor aset statis (Vite '?url') — di Maestro ditangani webpack sebagai URL string.
declare module "*.svg" {
  const src: string;
  export default src;
}
declare module "*.webp" {
  const src: string;
  export default src;
}
