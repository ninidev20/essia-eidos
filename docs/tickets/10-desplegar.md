# 10 · Desplegar la app

**Estado:** paso de Ricardo en Cloudflare (conectar Workers Builds)

- **Dominio decidido (2026-12-11, Ricardo):** `eidos.essia.ninidev20.dev`. Ya está en `cloudflare.config.ts` como Custom Domain del Worker `essia-eidos`, así que se crea al desplegar.
- **Certificado:** Universal SSL solo cubre un nivel de subdominio, pero un Custom Domain de Workers genera su propio certificado que sí cubre `eidos.essia.ninidev20.dev`. No hace falta Advanced Certificate Manager.
- **Falta:** conectar Workers Builds a `ninidev20/essia-eidos` (nombre del Worker `essia-eidos`) en la cuenta de Cloudflare de NiniDev20. Después, el ticket 06 del sitio añade el botón «Probar Eidos».
