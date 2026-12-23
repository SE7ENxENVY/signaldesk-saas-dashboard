declare module "virtual:assets" {
  const assets: Record<string, { body: string; type: string; redirect?: string }>;
  export default assets;
}
