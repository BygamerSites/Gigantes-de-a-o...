# Áudio de Gigantes de Aço

Este pacote contém áudio original sintetizado localmente, sem trechos do filme ou samples protegidos. Os efeitos e trilhas em `audio/*.mp3` são pequenos e codificados em 128 kbps.

## Motor

O motor está no último bloco `<script>` de `index.html`. Ele expõe `SFX.play(nome)`, `SFX.music(nome)`, `SFX.voice(nome)`, volumes separados, pré-carregamento sob demanda, botão de mudo, desbloqueio no primeiro toque e parada ao voltar ao menu. As vozes são exclusivas: a fala anterior é interrompida ao avançar manualmente e o avanço automático aguarda o fim do áudio. A ausência de um arquivo não interrompe o jogo; efeitos essenciais têm fallback Web Audio.

## Arquivos

- UI: `ui_click`, `ui_confirm`, `ui_back`, `pause_on`, `pause_off`.
- Combate: socos, impactos metálicos, passos, servos, sucata, faíscas, sino, queda, K.O., slow motion e público.
- Fatalities: `fatal_head_steel_v2`, `fatal_arm_steel_v2`, `fatal_chest`.
- Ambientes: `amb_space`, `amb_street`, `amb_junkyard`, `amb_arena`.
- Música nova convertida: `music_menu_custom` (tela inicial), `music_fight_custom` e `music_fight_alt_custom` (lutas/mapas e HQ), `music_final_custom` (última luta e créditos). Todas as trocas usam crossfade de aproximadamente 850 ms.
- Vozes reais do locutor: `ann_round1` a `ann_round5`, `ann_last_round`, `ann_decisive`, `ann_fight`, `ann_ko`, `ann_finish_him`, `ann_fatality`, `ann_atom_rises`, `ann_end_fight`, `ann_judges`, `ann_winner_zeus`, `tut_good` e `tut_bad`.
- Vozes reais da HQ: arquivos agrupados por personagem (`hq_narrador`, `hq_max`, `hq_charlie`, `hq_empresario`, `hq_locutor_final`, `hq_multidao_atom`) e clipes individuais sincronizados com os painéis da HQ 1 (`hq1_01` a `hq1_07`), todos os painéis das HQs 1, 2 e 3 (`hq1_01` a `hq1_07`, `hq2_01` a `hq2_10` e `hq3_01` a `hq3_06`) e as HQs 4 e 5 (`hq4_01` a `hq4_10` e `hq5_01` a `hq5_09`).
- Efeitos reais adicionais: `bell_start_real`, `bell_end_real`, `hit_metal_real`, `shock_electric_real`, `fatal_head_real` e `fatal_arm_real`, `punch_heavy_modified`, `punch_metal_modified`, `bat_hit_modified`, `knee_break_extended_no_voice`, `finish_him_steel_electric` e `steel_sparks_v2`.

As chamadas foram ligadas a rounds, golpes normais, soco com sucata, choque elétrico, dano, K.O., fatality, pausa, menu, tutorial, mapas, luta e créditos. As falas do locutor e tutorial agora são arquivos reais `.mp3` gerados em português brasileiro, com fallback para `SpeechSynthesis` caso algum arquivo não carregue.

## Observações

O arquivo principal é `index.html` e o pacote foi enviado ao repositório autorizado. As falas das HQs 4 e 5 estão em clipes individuais e são acionadas por `hqStep` conforme o painel avança. As quatro primeiras páginas continuam preservadas no HTML; seus balões precisam ser transcritos depois caso se deseje clipe individual para cada painel.


Os arquivos enviados pelo usuário ficam na raiz como fontes; as versões modificadas usadas pelo jogo ficam em `audio/`.

As trilhas antigas foram removidas de `audio/`; os quatro arquivos convertidos pelo jogo são as versões `_custom.mp3`.

- `fatal_head_finish_sparks.mp3`, `fatal_arm_finish_sparks.mp3` e `fatal_chest_finish_sparks.mp3`: mixes externos de arrancada/impacto correspondentes, faíscas e Finish Him, com ganho forte e limitador; os três são acionados no momento da separação visual em volume especial.
