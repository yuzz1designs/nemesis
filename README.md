# Project Nemesis

Jogo de sobrevivência zombie (three.js) com coop até 4 jogadores.

- `public/` — o jogo (é o que o browser carrega)
- `src/worker.js` — servidor na Cloudflare: serve o jogo e tem uma sala por mundo para o coop
- `wrangler.jsonc` — configuração da Cloudflare

Cada vez que este repositório recebe uma alteração, a Cloudflare volta a publicar o jogo sozinha.
