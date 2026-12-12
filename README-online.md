# Modo online P2P — Gigantes de Aço

O navegador do host é a autoridade da partida. O serviço em `server/signaling-server.mjs` é somente um sinalizador: cria salas temporárias, gera códigos de quatro letras e troca ofertas WebRTC/ICE. Ele não recebe nem retransmite posições, golpes, vida ou estado da partida.

## Rodar o sinalizador

```bash
npm install
npm start
```

O serviço expõe `GET /health` e WebSocket em `/ws`, por padrão na porta `8787`. Publique-o com HTTPS/WSS e defina no site:

```html
<script>window.GDA_SIGNALING_URL='wss://seu-dominio/ws'</script>
```

Depois da negociação, o cliente usa `RTCDataChannel` diretamente entre os jogadores. O host abre o canal para os demais e poderá distribuir o estado autoritativo da luta. A camada atual já possui o lobby público/código, seleção de história cooperativa ou versus, limite de 2/4 jogadores, equipes, pronto e evento de início P2P. A adaptação das rotinas de combate para enviar inputs/estado pelo `gda-online-data` é a próxima etapa de gameplay.

As salas são temporárias e ficam em memória apenas no sinalizador; reiniciá-lo encerra convites pendentes, mas não é necessário durante a partida P2P já conectada.
