/* Shared shape for the build-time site statistics the chrome renders
   (faceplate LCD readout, footer counters, build manifest). Type-only on
   purpose: computed on the server by siteStats() in site-shell.tsx and
   passed into the client shell as props, so the client components never
   need to import the article/gear data modules themselves. */
export type SiteStats = {
  entryCount: number;
  lastPublish: string;
  articleCount: number;
  gearCount: number;
  /* UTC build date baked into the generated content module. */
  generatedAt: string;
  /* Every display code (articles + gear + tools) for the footer manifest. */
  codes: string[];
};
