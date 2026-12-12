# Modo online do Gigantes de Aço

O jogo usa **PeerJS/WebRTC P2P**: o primeiro navegador que ocupa o ID público vira host e os seguintes entram como convidados. Também há salas privadas com códigos de quatro letras. PeerJS Cloud é usado para descoberta e sinalização; não há um servidor de jogo dedicado.

## Como jogar

1. Abra a página publicada em HTTPS e escolha **Modo online**.
2. Escolha o lutador e informe seu nome antes de criar ou entrar em uma sala.
3. Entre na **Sala pública** ou crie/entre em uma sala privada com o código de quatro letras.
4. Na sala, confira os jogadores e o modo. Convidados escolhem o próprio time quando o modo de equipes está ativo e depois marcam **Ficar pronto**. O host escolhe o modo e inicia a partida.
5. A sala aceita até **quatro pessoas**. O host controla o primeiro assento; cada convidado controla o robô associado ao próprio assento. O host mantém a simulação e retransmite snapshots.

## Modos disponíveis

- **Exatamente 2 jogadores:** o host escolhe **História em dupla** ou **Contra (1×1)**. A campanha cooperativa é disputada por duas pessoas contra equipes de CPUs e percorre quatro capítulos, com adversários e arenas diferentes. **Contra** é um duelo entre os dois lutadores escolhidos.
- **Mais de 2 jogadores (3–4):** o host escolhe **2 equipes** ou **Todos contra todos**. Em equipes, cada participante escolhe Time 1 ou Time 2; ambos precisam ter ao menos uma pessoa antes de iniciar. No todos contra todos, cada pessoa luta por si e vence o último robô sobrevivente. História em dupla não aparece nem pode ser iniciada com mais de duas pessoas.
- Se alguém sair antes da partida, as opções voltam a refletir o total de pessoas na sala. Quando a partida já começou, novos participantes não são aceitos.

A revanche ou a continuação da história usa a mesma sala. **Sair da sala** ou voltar ao lobby encerra/pausa a partida conforme o papel do participante.

## Sincronização e controles

O host mantém a simulação, valida o assento de cada convidado para seus comandos e retransmite snapshots da luta, vida, rounds e resultado. Movimentos são enviados até 30 vezes por segundo; snapshots seguem aproximadamente a cada 15 vezes por segundo. O host é uma autoridade apenas dentro da sessão P2P, não um servidor confiável.

No celular, o joystick movimenta o robô, os botões de punho acionam golpes, inclinar o aparelho controla a inclinação/giro equivalente a Q e E, e o botão **☠** aparece no **Finish Him** para o jogador que venceu — inclusive para um convidado. Safari no iOS pode solicitar permissão de movimento na primeira interação; a página precisa estar em HTTPS. A música do menu começa depois da introdução.

O Midas usa intervalos de ataque mais curtos no começo das lutas; a alteração é específica a ele e não acelera os demais robôs.

## Dependências e limites

O modo depende da internet, do PeerJS Cloud para sinalização e de a rede permitir WebRTC. O host precisa manter a página aberta durante a partida. Se o host ou a conexão cair, não há recuperação automática de sessão; os clientes precisam voltar ao lobby. O P2P é adequado para partidas casuais entre amigos, não para competição ranqueada ou com prêmios.

## Verificações

A validação local inclui análise sintática do `online-client.js` e dos scripts embutidos no `index.html`, além de testes de sala com conexões PeerJS simuladas em navegador. O Chromium local confirma carregamento e interface, mas **não substitui um teste P2P real** entre dispositivos/redes diferentes no endereço HTTPS publicado.
