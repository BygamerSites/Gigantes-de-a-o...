# Modo online — Gigantes de Aço

O cliente continua em `index.html` e o servidor de salas fica em `server/room-server.mjs`.

## Rodar localmente

```bash
npm install
npm start
```

O servidor expõe `GET /health` e WebSocket em `/ws`, por padrão na porta `8787`. Para testar no jogo local, defina antes de carregar a página:

```js
window.GDA_ONLINE_URL = 'ws://localhost:8787/ws';
```

A primeira versão implementa sala pública, código de quatro caracteres, host, entrada por código, migração básica de host, história cooperativa para dois jogadores, versus para até quatro jogadores, times, pronto e início. As mensagens `input`, `pose` e `action` já são retransmitidas pela sala; a integração dessas mensagens com a simulação de luta e a publicação WSS são a próxima etapa.

As salas são temporárias e mantidas em memória. Reiniciar o servidor encerra as salas abertas.
