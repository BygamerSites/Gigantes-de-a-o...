# Modo online do Gigantes de Aço

O jogo usa **PeerJS/WebRTC P2P**, seguindo o fluxo de sala pública do modo online de BedWars: o primeiro navegador ocupa o ID público e vira host; o próximo entra como convidado. Também há salas privadas com códigos de quatro letras. O PeerJS Cloud é usado para descoberta e sinalização; não existe um servidor de jogo dedicado.

## Como jogar

1. Abra a página publicada em HTTPS e escolha **Modo online**.
2. Para jogar com qualquer pessoa que esteja procurando partida, selecione **Sala pública**. O primeiro jogador vira host; o seguinte entra como convidado.
3. Para convidar alguém, o host cria uma sala privada e compartilha o código de quatro letras; o outro jogador escolhe **Entrar com código**.
4. O convidado marca **Ficar pronto**. O host inicia o duelo quando os dois jogadores aparecem na sala.
5. O host controla o robô 1 e o convidado controla o robô 2. O duelo usa uma arena e robôs iguais para os dois navegadores. A revanche permanece na mesma sala; **Sair da sala** encerra a conexão.

## Sincronização e controles

O host mantém a simulação da luta e valida ações recebidas do convidado. O convidado envia seus controles até 30 vezes por segundo; o host retransmite snapshots do estado da luta a aproximadamente 15 vezes por segundo. O resultado, a vida e as transições de round seguem o snapshot do host. A pausa também é solicitada ao host.

No celular, o joystick movimenta o robô, os dois botões de punho acionam golpes diretamente, e inclinar o aparelho para os lados controla a inclinação/giro equivalente a Q e E. Safari no iOS pode pedir permissão para acesso ao movimento na primeira interação; a tela precisa estar em HTTPS. O vídeo de introdução termina ou é pulado antes de a música do menu iniciar.

## Dependências e limites

A partida é P2P entre navegadores, mas depende da internet, do PeerJS Cloud para sinalização e de a rede permitir WebRTC. O host precisa manter a página aberta durante a partida. Se o host ou a conexão cair, a partida é pausada e é preciso voltar ao lobby; não há recuperação de sessão ou reconexão automática.

O jogo oferece **duelo 1×1** online. História cooperativa e partidas com quatro jogadores não estão implementadas. O host é um dos navegadores participantes, não um árbitro em servidor confiável; o modo é adequado para partidas casuais entre amigos, não para competição ranqueada ou com prêmios.

## Verificações

A verificação do código inclui análise sintática de `online-client.js` e do script principal embutido no `index.html`, além de carregamento local em Chromium headless. A conexão P2P real depende de dois navegadores em redes acessíveis e deve ser testada no endereço HTTPS publicado.
