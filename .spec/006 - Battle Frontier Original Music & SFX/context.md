# Spec 006 — Músicas e Efeitos Sonoros Originais (Motor GBA M4A do Pokémon Emerald)

## Contexto e relação com as Specs 001–005

- Nas **Specs 001–004** construímos o motor 3D/2.5D HD-2D, o mapa completo da Battle Frontier (`128×72` tiles do `pokeemerald-expansion`), as 24 construções 3D e todo o cenário externo (árvores, bandeiras ao vento, arcos passáveis e mobiliário).
- Na **Spec 005** demos vida aos 50 NPCs, às 13 placas e às 9 interações especiais originais, com um sintetizador simples de placeholder em `src/audio/gbaSfx.ts` (osciladores básicos sem trilha sonora e sem samples originais).

Nesta **Spec 006**, substituímos o áudio placeholder pelo **áudio 100% original do Pokémon Emerald** extraído diretamente do `vendor/pokeemerald-expansion/sound/` (mantendo zero arquivos de áudio copyrighted versionados no Git — tudo gerado automaticamente no `npm run map:import` / `npm run build:vercel`, exatamente como sprites e mapas):

- **Trilha sonora original da Battle Frontier (`MUS_B_FRONTIER`)** tocando em loop musical perfeito (`intro → [ loop ]`) com os samples reais do soundbank GBA/Roland SC-88 Pro;
- **Jukebox opcional com os temas das 7 instalações da Battle Frontier** (`Battle Tower`, `Battle Dome`, `Battle Palace`, `Battle Arena`, `Battle Factory`, `Battle Pike` e `Battle Pyramid`) selecionável no HUD compacto ou no painel Leva;
- **Efeitos sonoros originais de overworld** (`se_select`, `se_click`, `se_failure`, `se_wall_hit`, `se_ledge`, `se_sudowoodo_shake` e `se_m_waterfall`) + **cries PCM originais** de **Zigzagoon** (`zigzagoon.wav`) e **Sudowoodo** (`sudowoodo.wav`);
- **Autoplay seguro no primeiro gesto do usuário**, controles independentes de volume (`musicVolume` e `sfxVolume`), mudo global e **ducking suave** da música durante cries e eventos importantes.

## Decisões arquitetônicas

| # | Decisão | Motivo |
|---|---|---|
| 1 | **Extração automatizada no `npm run map:import` (gitignored em `public/audio/pokeemerald/`):** um novo extrator (`scripts/pokeemerald/extractAudio.ts`) lê `sound/songs/midi/midi.cfg`, os 8 `.mid` de música + 7 `.mid` de SFX, os `sound/voicegroups/*.inc` (incluindo `voice_keysplit` e `voice_keysplit_all`/drumsets), `sound/keysplit_tables.inc`, `sound/direct_sound_data.inc` e `sound/programmable_wave_data.inc`, copiando apenas os `.wav` e `.pcm` efetivamente referenciados (~200–450 KB no total!) + os cries `zigzagoon.wav` e `sudowoodo.wav` e gravando um manifesto compacto `public/audio/pokeemerald/audio-manifest.json`. | Reproduz o áudio original do GBA com fidelidade total sem versionar assets protegidos no repositório e funcionando automaticamente tanto localmente quanto no deploy `build:vercel`. |
| 2 | **Parser binário puro de MIDI + WAV `smpl` chunk + voicegroups M4A (`src/logic/pokeemerald/m4aParser.ts`):** lógica 100% pura e testada via TDD que decodifica Standard MIDI Files (tempo, `noteOn`/`noteOff`, `programChange`, `controlChange` volume/expression/pan/modulation/pitchBendRange, `pitchBend`, e marcadores de loop `[` e `]` da convenção `mid2agb`), metadados de loop/pitch dos chunks `smpl` de cada `.wav` e definições `voice_directsound` / `voice_square_1` / `voice_square_2` / `voice_programmable_wave` / `voice_noise` / `voice_keysplit` / `voice_keysplit_all`. | Permite validar todo o parsing binário e de tabelas GBA por testes unitários determinísticos antes de tocar uma única nota no navegador. |
| 3 | **Sintetizador & Sequenciador Web Audio M4A em tempo real (`src/audio/m4aSynth.ts` + `src/audio/m4aSequencer.ts`):** em vez de pré-renderizar WAVs gigantes (~20 MB/faixa), o navegador carrega os `.wav` minúsculos (~5–15 KB cada) em `AudioBuffer` cacheados e executa um sequenciador lookahead preciso (`AudioContext.currentTime`, janela ~120ms) que agenda notas DirectSound (com `loopStart`/`loopEnd`, `playbackRate` por semitom + pitch bend, ADSR fiel ao GBA, stereo panning e filtro leve) e canais PSG (Square com duty cycle `12.5%`/`25%`/`50%`/`75%`, Programmable Wave 4-bit via `PeriodicWave`/buffer e Noise LFSR). | Carregamento quase instantâneo (<500 KB), loop musical sem emenda (`intro` toca uma vez e o trecho `[ → ]` repete infinitamente), polifonia limpa para BGM + SFX simultâneos e troca de faixa imediata na jukebox. |
| 4 | **Motor de áudio unificado (`src/audio/audioEngine.ts` + `src/state/audioStore.ts`):** gerencia desbloqueio automático no primeiro gesto do usuário (`keydown` ou `pointerdown`), barramento separado `musicGain` e `sfxGain` (com `masterGain`), crossfade suave (~350ms) ao trocar de faixa na jukebox, **ducking suave** da música (atenua `musicGain` para ~35% por ~700–1100ms e restaura com rampa suave) ao tocar cries de Pokémon ou eventos marcantes, e cooldown anti-spam (~220ms) no `se_wall_hit` quando o jogador segura uma seta contra uma parede. | Garante experiência polida de console real, sem estalos, sem bloqueio de autoplay no Chrome e sem metralhar o som de colisão ao segurar direcional. |
| 5 | **Cries PCM reais com pitch/playback fiel (`zigzagoon.wav` e `sudowoodo.wav`):** carregados diretamente como `AudioBuffer` do `audio-manifest.json` e reproduzidos no barramento `sfxGain` com ducking automático na música; o script do Sudowoodo toca o `sudowoodo.wav` original logo após `"The weird tree attacked!"` (como no `BattleFrontier_OutsideEast/scripts.inc` linha 125: `playmoncry SPECIES_SUDOWOODO, CRY_MODE_ENCOUNTER`!). | Substitui os cries artificiais da Spec 005 pelos gritos icônicos autênticos da Gen 3. |
| 6 | **Integração completa de SFX de gameplay (Q2):** além de atualizar `gbaSfx.ts` (diálogos/menus/Sudowoodo/Zigzagoon) para delegar ao motor M4A com fallback seguro, conectar `se_ledge` ao iniciar pulo de barranco (`moveKind === 'jump'`) e `se_wall_hit` ao tentar caminhar contra tile bloqueado/NPC (`!moved` com tecla pressionada) no `Player.tsx` / `playerStore.ts`. | Traz a sensação tátil completa de caminhar, pular ledges e interagir no Pokémon Emerald. |
| 7 | **Jukebox compacta no canto inferior esquerdo + sliders no Leva (Q1 + Q3):** evoluir o botão `SFX ON/OFF` da Spec 005 para um controle compacto de áudio HD-2D no canto inferior esquerdo (`bottom: 16, left: 16`, livre do `Perf` e do `Leva`) exibindo o botão de mudo global + nome da faixa atual + seletor rápido para alternar entre o tema da **Battle Frontier** e os temas das **7 instalações**; no painel Leva (`NPCs & Áudio`), adicionar `musicVolume` (`0..1`), `sfxVolume` (`0..1`), `musicTrack` (dropdown com as 8 faixas) e `soundEnabled`. | Mantém a tela limpa durante a exploração enquanto permite curtir todas as 8 músicas originais da Battle Frontier com 1 clique. |
| 8 | **Fallback gracioso em ambientes headless / sem áudio / sem manifesto:** se `AudioContext` não existir, estiver suspenso antes do gesto do usuário ou o manifesto ainda estiver carregando, todas as chamadas de áudio são *no-op* silenciosos sem jamais lançar erro nem travar gameplay ou E2E. | Preserva zero erros de console no Playwright/Chromium e degradação limpa em qualquer navegador. |

## Objetivo

Trazer a trilha sonora e o sound design autênticos do Pokémon Emerald para a Battle Frontier 3D:

- **Música oficial `MUS_B_FRONTIER`** iniciando suavemente no primeiro gesto do usuário e tocando em loop contínuo fiel (`intro → loop`);
- **Jukebox com as 8 faixas oficiais** da ilha (`Battle Frontier` + as 7 instalações) com troca fluida;
- **Todos os efeitos sonoros originais de overworld** (`se_select`, `se_click`, `se_failure`, `se_wall_hit`, `se_ledge`, `se_sudowoodo_shake`, `se_m_waterfall`) e **cries PCM originais** (`zigzagoon.wav` e `sudowoodo.wav`) integrados ao gameplay e às interações da Spec 005;
- **Controles completos de áudio** (mudo global, volumes separados BGM/SFX no Leva, seletor de faixa no HUD inferior esquerdo e ducking suave nos cries);
- **Zero regressões de FPS (~60+ fps)**, **zero erros de console**, cobertura TDD dos parsers/sequenciador M4A e testes E2E no Chrome.

## Catálogo oficial de áudio extraído do `pokeemerald-expansion`

### 1. Músicas (8 faixas da Battle Frontier)

| ID | Título no HUD | Arquivo `.mid` | Voicegroup | Volume base (`-V`) |
|---|---|---|---|---:|
| `mus_b_frontier` | **Battle Frontier** (padrão) | `mus_b_frontier.mid` | `b_frontier` | `94` |
| `mus_b_tower` | **Battle Tower** | `mus_b_tower.mid` | `b_tower` | `100` |
| `mus_b_dome` | **Battle Dome** | `mus_b_dome.mid` | `b_dome` | `90` |
| `mus_b_palace` | **Battle Palace** | `mus_b_palace.mid` | `b_palace` | `105` |
| `mus_b_arena` | **Battle Arena** | `mus_b_arena.mid` | `b_arena` | `90` |
| `mus_b_factory` | **Battle Factory** | `mus_b_factory.mid` | `b_factory` | `100` |
| `mus_b_pike` | **Battle Pike** | `mus_b_pike.mid` | `b_pike` | `92` |
| `mus_b_pyramid` | **Battle Pyramid** | `mus_b_pyramid.mid` | `b_pyramid` | `79` |

### 2. Efeitos sonoros originais (7 SFX `.mid` + 2 cries `.wav`)

| ID interno (`GbaSfxId`) | Fonte no `pokeemerald-expansion` | Gatilho no gameplay |
|---|---|---|
| `blip` | `se_select.mid` (`rs_sfx_1`, `-V080`) | Abrir/avançar caixa de diálogo, confirmar opção de menu |
| `select` | `se_click.mid` (`rs_sfx_1`, `-V110`) | Mover cursor em menus de escolha (`Ferry Attendant`, `Sudowoodo`) |
| `cancel` | `se_failure.mid` (`rs_sfx_1`, `-V120`) | Cancelar menu de escolha (`Esc`/`Backspace`/`X`) |
| `wall-hit` | `se_wall_hit.mid` (`rs_sfx_1`) | Tentar andar contra parede, prédio, árvore, borda ou NPC (com cooldown ~220ms) |
| `ledge` | `se_ledge.mid` (`rs_sfx_1`, `-V100`) | Pular barranco unidirecional (ledge de 2 tiles) |
| `sudowoodo-shake` | `se_sudowoodo_shake.mid` (`frlg_sfx`, `-V077`) | Interagir com o Sudowoodo ou após usar Wailmer Pail |
| `water` | `se_m_waterfall.mid` (`rs_sfx_2`) | Regar o Sudowoodo com a Wailmer Pail |
| `zigzagoon-cry` | `cries/zigzagoon.wav` (PCM direto) | Interagir com o Zigzagoon (com ducking suave da BGM) |
| `sudowoodo-cry` | `cries/sudowoodo.wav` (PCM direto) | Ataque do Sudowoodo ao usar Wailmer Pail (com ducking suave da BGM) |

## Escopo

### Incluído na Spec 006

- [ ] Parser puro M4A (`src/logic/pokeemerald/m4aParser.ts`) para Standard MIDI Files (incluindo loops `[` / `]`), chunks `smpl` de arquivos `.wav` e voicegroups GBA (`directsound`, `square_1/2`, `programmable_wave`, `noise`, `keysplit`, `keysplit_all`) com suíte TDD.
- [ ] Extrator automatizado (`scripts/pokeemerald/extractAudio.ts`) integrado ao `npm run map:import` gerando `public/audio/pokeemerald/audio-manifest.json` + apenas os `.wav`/`.pcm` referenciados pelas 8 músicas, 7 SFX e 2 cries (gitignored, compatível com `build:vercel`).
- [ ] Motor Web Audio M4A em tempo real (`src/audio/m4aSynth.ts`, `src/audio/m4aSequencer.ts`, `src/audio/audioEngine.ts`) com polifonia BGM + SFX, canais DirectSound + PSG, loop intro→corpo sem cliques, crossfade entre faixas e ducking suave em cries.
- [ ] Store reativa (`src/state/audioStore.ts`) + integração em `src/audio/gbaSfx.ts`, `src/logic/npcScripts.ts` (adicionar `sudowoodo-cry`), `src/player/Player.tsx` (`ledge` e `wall-hit` com cooldown + desbloqueio no primeiro gesto).
- [ ] Controle compacto de áudio + jukebox das 8 faixas no canto inferior esquerdo (`src/ui/AudioControl.tsx`, substituindo o botão antigo em `DialogueBox.tsx`) + controles `musicVolume`, `sfxVolume`, `musicTrack` e `soundEnabled` no Leva (`src/debug/visualControls.ts`).
- [ ] Exposição de estado de áudio em `window.__game.audio()` + testes unitários, integridade do `audio-manifest.json` e testes E2E no Chrome.

### Fora da Spec 006

- Músicas de batalha (`mus_vs_frontier_brain`, `mus_vs_wild`, etc.) e cries dos demais 384 Pokémon — ficarão para a spec de Batalhas (o motor M4A construído aqui já suportará adicioná-los apenas listando no extrator!).
- Troca automática de música por zona/proximidade (a jukebox permite trocar manualmente quando quiser, mantendo `MUS_B_FRONTIER` fiel ao mapa externo original).
- Reverb hardware fiel ao DMA do GBA (usaremos mixagem limpa estéreo com leve filtro passa-baixa opcional para timbre quente de GBA sem pesar CPU).

## Impacto na arquitetura

```text
src/logic/pokeemerald/
  m4aParser.ts                 # parser puro: SMF MIDI (+ loops [ / ]), WAV smpl chunk, voicegroups & keysplits GBA
  m4aParser.test.ts            # testes TDD de MIDI, loop markers, smpl chunk e resolução de voicegroups
scripts/pokeemerald/
  extractAudio.ts              # extrai 8 BGMs, 7 SFX, 2 cries e samples .wav/.pcm para public/audio/pokeemerald/
  extractAudio.test.ts         # testes TDD do extrator de manifesto de áudio
scripts/
  import-battle-frontier.ts    # chama extractBattleFrontierAudio(repoDir, outAudioDir) ao importar mapa
src/audio/
  types.ts                     # tipos de AudioManifest, ParsedMidiSong, VoiceDef, SampleMeta, MusicTrackId
  m4aSynth.ts                  # sintetizador Web Audio de vozes M4A (DirectSound PCM loop + PSG Square/Wave/Noise)
  m4aSequencer.ts              # sequenciador lookahead preciso com loop intro -> [ ] e controle de ganho/tempo
  audioEngine.ts               # singleton: desbloqueio no 1º gesto, BGM/SFX buses, crossfade, ducking e cache WAV
  gbaSfx.ts                    # delega todos os 9 GbaSfxId (incluindo wall-hit, ledge, sudowoodo-cry) ao audioEngine
src/state/
  audioStore.ts                # estado reativo: unlocked, muted, musicVolume, sfxVolume, currentTrack, playing
  interactionStore.ts          # sincroniza soundEnabled com audioStore
src/logic/
  npcScripts.ts                # adiciona GbaSfxId 'wall-hit' | 'ledge' | 'sudowoodo-cry' e toca cry no Sudowoodo
src/player/
  Player.tsx                   # dispara sfx 'ledge' no pulo, 'wall-hit' (com cooldown) na colisão e desbloqueia áudio
src/ui/
  AudioControl.tsx             # widget compacto no canto inferior esquerdo: mudo + seletor de faixa (8 músicas)
  DialogueBox.tsx              # remove botão antigo de SFX (migrado para AudioControl)
src/debug/
  visualControls.ts            # adiciona musicVolume, sfxVolume e musicTrack na pasta NPCs & Áudio
  exposeGameState.ts           # expõe window.__game.audio() para E2E
```

## Requisitos de fidelidade, UX e performance

| Aspecto | Abordagem técnica |
|---|---|
| Fidelidade musical GBA | Uso direto dos `.mid`, voicegroups e samples `.wav` originais do `pokeemerald-expansion` com leitura real de loop points (`smpl` chunk) e marcadores `[` / `]` de loop musical. |
| Loop sem cliques | Sequenciador agenda eventos no relógio de alta precisão do `AudioContext` (`currentTime + lookahead`) com envelopes curtos de release (~15ms mínimo) para evitar estalos ao reiniciar o loop ou trocar de faixa. |
| Autoplay compliance | Nenhum `AudioContext` é iniciado antes do primeiro evento `keydown` ou `pointerdown` do usuário; assim que desbloqueado (se não mutado), `MUS_B_FRONTIER` inicia com fade-in suave de ~250ms. |
| Peso dos assets | Apenas os `.wav`/`.pcm` realmente usados pelas 8 músicas + 7 SFX + 2 cries são copiados para `public/audio/pokeemerald/` (~300–500 KB totais, gitignored e gerados no `map:import`). |
| Performance & estabilidade | Pré-carregamento assíncrono em background após o mapa abrir sem bloquear renderização 3D; meta mantida de ~60+ fps e zero erros de console mesmo em navegadores headless sem dispositivo de som. |

## Questões em aberto

Nenhuma — todas as decisões (Q1–Q3) foram alinhadas com o usuário. Próximo passo: enviar **`Task`** para gerar o `tasks.md` detalhado por fases.
