# POSTNOBILL

Open-source source code for the Postnobill link-in-bio app.

This repository is a sanitized export of the Lovable project. Runtime secrets are not included. Create a local `.env` from `.env.example` and provide the required Lovable/Supabase values through your deployment environment.

The export includes the application source, database migrations, configuration, tests, and SVG brand marks. Lovable-managed raster assets are not included because the source connector does not expose their binary contents; replace those assets before production deployment if needed.

## Development

```sh
bun install
bun run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
- Lovable Cloud / Supabase
