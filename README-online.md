# Modo online do Gigantes de Aço

O modo online usa **PeerJS/WebRTC**, seguindo a arquitetura do modo online do repositório BedWars. Não existe servidor de jogo próprio: o primeiro jogador que abre a sala é o host e mantém as conexões dos demais jogadores. O host será a autoridade para o estado da partida quando a simulação online for ativada.

## Como usar

1. Abra o `index.html` publicado em uma página HTTPS.
2. Clique em **Modo online**.
3. Clique em **Sala pública**. O primeiro jogador ocupa o ID público e vira o host; os próximos entram na sala pública.
4. Para convidar jogadores diretamente, o host pode criar uma sala privada e compartilhar o código de quatro letras. Os convidados clicam em **Entrar com código**.
5. O host escolhe **Contra** (até quatro jogadores) ou **História cooperativa** (dois jogadores), aguarda os jogadores ficarem prontos e inicia.

## Dependência de rede

A partida é P2P entre navegador e navegador, mas o PeerJS Cloud é usado para descoberta/sinalização inicial e para atravessar a conexão WebRTC. Portanto, os jogadores precisam de internet e a rede precisa permitir WSS/WebRTC. Isso não é um servidor dedicado do jogo e nenhum estado da partida é retransmitido por um backend nosso.

## Limitações atuais

O lobby, a criação/entrada de salas, a seleção do modo, o pronto e a autoridade do host já estão preparados. A próxima etapa é ligar todos os inputs e snapshots da luta à camada `GDAOnline.broadcast`, mantendo a simulação offline intacta. O ponto de integração está em `online-client.js`, nos eventos `gda-online-start` e `gda-online-data`.
