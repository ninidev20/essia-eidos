# 10 · Desplegar la app

**Estado:** hecho (2026-12-11): en línea en `eidos.essia.ninidev20.dev` y enlazada desde el sitio (#4 de essia-site)

- **Dominio decidido (2026-12-11, Ricardo):** `eidos.essia.ninidev20.dev`. Ya está en `cloudflare.config.ts` como Custom Domain del Worker `essia-eidos`, así que se crea al desplegar.
- **Certificado:** Universal SSL solo cubre un nivel de subdominio, pero un Custom Domain de Workers genera su propio certificado que sí cubre `eidos.essia.ninidev20.dev`. No hace falta Advanced Certificate Manager.
- **Workers Builds:** conectado a `ninidev20/essia-eidos` (Worker `essia-eidos`). Build `bun run build`; deploy `bunx cf deploy --prebuilt --mode production`. `cf build` y `cf deploy` sin `--prebuilt` fallan en la raíz del workspace de Bun.
- **Sitio:** el botón «Probar Eidos» ya está en la portada, la barra, la ficha y el pie (essia-site #4).
