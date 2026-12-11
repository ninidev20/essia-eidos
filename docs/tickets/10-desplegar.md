# 10 · Desplegar la app

**Estado:** Workers Builds conectado (2026-12-11)

- **Dominio decidido (2026-12-11, Ricardo):** `eidos.essia.ninidev20.dev`. Ya está en `cloudflare.config.ts` como Custom Domain del Worker `essia-eidos`, así que se crea al desplegar.
- **Certificado:** Universal SSL solo cubre un nivel de subdominio, pero un Custom Domain de Workers genera su propio certificado que sí cubre `eidos.essia.ninidev20.dev`. No hace falta Advanced Certificate Manager.
- **Workers Builds:** conectado a `ninidev20/essia-eidos` (Worker `essia-eidos`). Build `bun run build`; deploy `bunx cf deploy --prebuilt --mode production`. `cf build` y `cf deploy` sin `--prebuilt` fallan en la raíz del workspace de Bun.
- **Siguiente:** el ticket 06 del sitio añade el botón «Probar Eidos».
