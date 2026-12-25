# Gokul Kiran Radhakrishnan — Personal Portfolio

A production-ready personal portfolio built with **React**, **TypeScript**, **Vite**, **Framer Motion**, **Three.js / React Three Fiber**, and **Supabase**.

## Highlights

- **Art-Directed Editorial Design & Motion**: Powered by **Framer Motion** (`<MotionConfig reducedMotion="user">`) with smooth `<AnimatePresence>` page transitions, staggered hero typography reveals, `layoutId` active navigation/filter indicators, and magnetic primary CTA interactions.
- **Custom 3D Computational Neural Manifold**: Lazy-loaded WebGL scene ([NeuralHero3D.tsx](src/components/Hero/NeuralHero3D.tsx)) featuring an octahedral AI kernel, geodesic tensor cage, Fibonacci neural nodes, animated synaptic signal pulses, orbital data rings, and pointer-responsive parallax with mobile/WebGL fallback.
- **Initial Brand Loader**: [PortfolioLoader.tsx](src/components/common/PortfolioLoader.tsx) with custom `GK` SVG monogram animation, font-readiness synchronization (no fake percentages), and session-only playback.
- **Full-Site Admin CMS (`/admin`)**: Secured via **Supabase Auth** + PostgreSQL Row-Level Security (`supabase/schema.sql`), with snake_case/camelCase mappers (`cmsSync.ts`) supporting Global Settings & Section Order, Profile & Hero, About, Experience, Projects & Case Studies, Skills, Education, Certifications, GitHub, Resume, Analytics, SEO, Appearance, AI Assistant FAQs, and Contact settings.
- **Google Tag Manager (`GTM-5P2LL5J9`) & EU/Germany Consent Mode v2**: Official head + noscript body installation in `index.html`, defaulting `analytics_storage` and `ad_storage` to `denied` until the visitor consents via `ConsentBanner` (updatable anytime via **Cookie Preferences** in the footer).
- **Interactive CMD Palette (`Ctrl+K` / `Cmd+K`) & 5 Themes**: Dark, Light, Midnight, Cyber, and Minimal themes synchronized with background modes and `localStorage`.
- **Restricted AI Portfolio Assistant**: Guardrailed assistant supporting local **Ollama**, serverless **Groq / Gemini**, and deterministic FAQ fallback.

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Configuration

Copy `.env.example` to `.env` (never commit `.env`):
1. **Supabase**: Create a free project, run `supabase/schema.sql`, disable public signups, create your admin user, and set `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`.
2. **AI Assistant**: Set `OLLAMA_BASE_URL` for local dev or `GROQ_API_KEY` / `GEMINI_API_KEY` on Vercel for `/api/chat`.
3. **Google Tag Manager**: Container `GTM-5P2LL5J9` is installed in `index.html` with Consent Mode v2. Verify firing in GTM Preview Mode or browser DevTools (`window.dataLayer`) after accepting analytics consent.
