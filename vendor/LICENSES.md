# Bibliothèques tierces hébergées avec Olympien

Ces fichiers sont copiés tels quels depuis les paquets npm officiels, afin que l'app ne charge plus de script depuis un CDN externe (confidentialité, sécurité et fonctionnement hors ligne).

| Fichier | Paquet | Version | Licence |
|---|---|---|---|
| `supabase-2.119.0.js` | `@supabase/supabase-js` (`dist/umd/supabase.js`) | 2.119.0 | MIT, © Supabase |
| `zxing-browser-0.2.1.min.js` | `@zxing/browser` (`umd/zxing-browser.min.js`) | 0.2.1 | MIT, © ZXing for JS |

Pour mettre à jour : télécharger le nouveau paquet avec `npm pack`, remplacer le fichier, puis modifier le nom dans `index.html`, `sw.js` et `server.js`.

## Polices
- **Cinzel** (Natan Rosenberg) et **Inter** (Rasmus Andersson), fichiers `vendor/fonts/*.woff2` (sous-ensemble latin) — licence SIL Open Font License 1.1, https://openfontlicense.org

- web-llm 0.2.89 (@mlc-ai/web-llm) — Apache-2.0 — vendor/web-llm-0.2.89.js (IA locale avancée, chargée uniquement si l'utilisateur l'active). Le modèle Qwen2.5-0.5B-Instruct (Apache-2.0) est téléchargé par l'appareil depuis huggingface.co, et sa bibliothèque WebAssembly depuis raw.githubusercontent.com.
