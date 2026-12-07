# Spec 006 — Músicas e Efeitos Sonoros Originais (Motor GBA M4A): tasks

Spec: [context.md](./context.md)

## Convenções

- **Branches:** cada fase tem sua branch `feat/<fase>`. A Fase 1 sai da branch atual consolidada (`release/005-npcs-interactions` ou `main` após merge), e cada fase sai da anterior. Ao final de todas as fases, fazer merge das branches em `release/006-original-music-sfx`.
- **Commits:** um commit por task, no formato `<tipo>(<escopo>): <descrição>`, com tipo `feat`, `test`, `chore` ou `docs`. Exemplo: `feat(audio): motor M4A Web Audio com DirectSound PCM e PSG`.
- **Checkbox:** marcar `[x]` logo depois de concluir a task, no mesmo commit.
- **TDD:** os módulos puros de parsing binário (`src/logic/pokeemerald/m4aParser.ts`), extração (`scripts/pokeemerald/extractAudio.ts`) e sequenciamento (`src/audio/m4aSequencer.ts`) têm testes unitários escritos e commitados **antes** da implementação, em tasks separadas.
- **Alterações:** qualquer desvio desta lista vai para o [Registro de alterações](#registro-de-alterações), para a fase afetada e para o PR.
- **Fidelidade GBA M4A:**
  - 100% dos assets de áudio vêm de `vendor/pokeemerald-expansion/sound/` no `npm run map:import` e são salvos em `public/audio/pokeemerald/` (gitignored);
  - cada `.mid` preserva seus marcadores reais de loop `[` (início do loop) e `]` (fim do loop) da convenção `mid2agb`;
  - cada `.wav` DirectSound preserva `sampleRate`, `baseNote` e `loopStart`/`loopEnd` lidos diretamente dos chunks `fmt` e `smpl`.

## Decisões tomadas nas tasks

| # | Decisão | Motivo |
|---|---|---|
| T1 | **Manifesto compacto `public/audio/pokeemerald/audio-manifest.json`:** armazena metadados leves em JSON (as 8 faixas BGM + 7 SFX pré-parseados em eventos cronológicos de segundos/ticks com `loopStartSec`/`loopEndSec`, definições resolvidas apenas dos voicegroups usados, metadados dos `.wav` + waveforms 4-bit `.pcm` embutidas como arrays de 32 valores `0..15`, e URLs dos 2 cries `zigzagoon.wav` e `sudowoodo.wav`). | Elimina parser de texto `.inc` no bundle do navegador, carrega instantaneamente (<500 KB contando os `.wav`) e mantém o player 100% determinístico. |
| T2 | **Sem dependência npm pesada para MIDI/WAV:** o parser de Standard MIDI File (SMF), WAV `fmt`/`smpl` e `.inc` de voicegroups é escrito em TypeScript puro (~250 linhas em `src/logic/pokeemerald/m4aParser.ts`) com cobertura unitária completa. | Zero dependências externas opacas, suporte exato às extensões GBA (`[`, `]`, `agbp`, `agbl`, `voice_keysplit`, `voice_keysplit_all`) e manutenção trivial. |
| T3 | **Sintetizador Web Audio M4A (`m4aSynth.ts`):** DirectSound usa `AudioBufferSourceNode` com `playbackRate = 2^((note - baseKey + bendSemitones)/12)` e `loopStart/loopEnd` em segundos; `voice_square_1/2` usa `PeriodicWave` com duty cycles GBA (`12.5%`, `25%`, `50%`, `75%`); `voice_programmable_wave` usa `AudioBuffer` cíclico de 32 amostras 4-bit; `voice_noise` usa buffer LFSR 7-bit/15-bit com `playbackRate` por nota. | Entrega timbre autêntico de Pokémon Emerald (trompetes, cordas, tímpanos, bateria SC-88 Pro + chiptune PSG) sem precisar de emulador ARM/WebAssembly. |
| T4 | **Barramento de mixagem e ducking (`audioEngine.ts`):** `musicGain` e `sfxGain` alimentam `masterGain` (com um `DynamicsCompressorNode` suave na saída para evitar clipping em passagens densas de trompetes/percussão); tocar um cry (`zigzagoon-cry` / `sudowoodo-cry`) aplica ducking suave em `musicGain` (baixa para 35% em 80ms, mantém ~850ms e restaura em 350ms). | Mixagem limpa sem distorção e destaque fiel aos cries de Pokémon sobre a trilha sonora. |
| T5 | **Cooldown anti-spam de `wall-hit` (`~240ms`):** quando o jogador mantém a seta pressionada contra parede ou NPC, `Player.tsx` dispara `playGbaSfx('wall-hit')` no ritmo clássico do GBA sem sobrepor sons a cada frame. | Mantém o feedback clássico e agradável sem poluição sonora. |
| T6 | **Autoplay seguro:** listeners `once` em `window` (`keydown` e `pointerdown`) desbloqueiam o `AudioContext` no primeiro gesto do usuário e iniciam automaticamente `mus_b_frontier` (se não mutado), sem jamais lançar exceção em ambientes headless. | 100% compatível com políticas de autoplay do Chrome e com Playwright headless. |
| T7 | **HUD compacto no canto inferior esquerdo (`AudioControl.tsx`):** substitui o botão simples `SFX ON/OFF` da Spec 005 por uma barra compacta pixel-HD-2D em `bottom: 16, left: 16` (`zIndex: 60`, totalmente livre do `Perf` e do `Leva`) com botão mudo (`AUDIO ON/OFF`) + seletor/dropdown das 8 músicas da Battle Frontier (`data-testid="audio-control"`, `data-testid="sound-toggle"`, `data-testid="music-select"`). | Mantém a ergonomia e testes existentes (`sound-toggle`) enquanto adiciona a jukebox completa da ilha. |

---

## Fase 1 — Parser Binário Puro GBA M4A: MIDI, WAV `smpl` e Voicegroups (`feat/audio-m4a-parser`)

- [x] **1.1 Criar `src/audio/types.ts` e testes unitários TDD de `src/logic/pokeemerald/m4aParser.test.ts` (falhando)**
  - **Criar** `src/audio/types.ts`:
    - exportar `MusicTrackId` (`'mus_b_frontier' | 'mus_b_tower' | 'mus_b_dome' | 'mus_b_palace' | 'mus_b_arena' | 'mus_b_factory' | 'mus_b_pike' | 'mus_b_pyramid'`), `MusicTrackMeta`, `M4aVoiceDef` (união discriminada: `directsound`, `square`, `wave`, `noise`, `keysplit`, `drumset`), `M4aSampleMeta` (`url`, `sampleRate`, `baseKey`, `loopStartSample`, `loopEndSample`, `looped`), `M4aMidiEvent`, `ParsedM4aSong` (`id`, `voicegroup`, `masterVolume`, `durationSec`, `loopStartSec`, `loopEndSec`, `events`), `AudioManifest`.
  - **Criar** `src/logic/pokeemerald/m4aParser.test.ts`. Testar que:
    - `parseSmfMidi(bytes)` decodifica um Standard MIDI File sintético (header MThd + tracks MTrk com tempo, `noteOn`, `noteOff`, `programChange`, `controlChange` 7/10/11, `pitchBend` e marcadores de texto `[` e `]`):
      - calcula timestamps exatos em segundos respeitando mudanças de tempo;
      - extrai `loopStartSec` (`[`) e `loopEndSec` (`]`);
      - pareia `noteOn`/`noteOff` ou preserva eventos ordenados por tempo;
    - `parseWavMeta(bytes)` lê chunks `fmt` (sampleRate), `smpl` (midiUnityNote, loopStart, loopEnd) e `data` de um WAV sintético (e também valida em `sc88pro_french_horn_60.wav` real se `vendor/pokeemerald-expansion` existir);
    - `parseKeysplitTables(source)` parseia `keysplit piano, 36` + `split 0, 55` / `split 1, 70` gerando mapeamento de faixas de notas MIDI;
    - `parseVoicegroupInc(source)` parseia `voice_group`, `voice_directsound`, `voice_directsound_no_resample`, `voice_square_1`, `voice_square_2`, `voice_programmable_wave`, `voice_noise`, `voice_keysplit` e `voice_keysplit_all`;
    - `parseDirectSoundDataInc(source)` e `parseMidiCfg(source)` mapeiam `DirectSoundWaveData_* -> caminho .wav` e `mus_b_frontier.mid -> { voicegroup: 'b_frontier', volume: 94 }`.

- [x] **1.2 Implementar `src/logic/pokeemerald/m4aParser.ts`**
  - **Criar** `src/logic/pokeemerald/m4aParser.ts`:
    - implementar `parseSmfMidi(bytes: Uint8Array, id: string, voicegroup: string, masterVolume: number): ParsedM4aSong` (com suporte completo a VLQ, running status, meta events `0x51` Set Tempo e `0x01`/`0x06` Text/Marker para `[` e `]`, múltiplos tracks mesclados e ordenados cronologicamente);
    - implementar `parseWavMeta(bytes: Uint8Array)` lendo chunks RIFF (`fmt `, `smpl`, `agbp`, `agbl`, `data`);
    - implementar `parseProgrammableWavePcm(bytes: Uint8Array): number[]` convertendo os 16 bytes packed 4-bit (32 nibbles) do GBA em 32 amostras normalizadas `[-1, 1]`;
    - implementar `parseKeysplitTables`, `parseVoicegroupInc`, `parseDirectSoundDataInc`, `parseProgrammableWaveDataInc` e `parseMidiCfg`.
  - **Como verificar:** `npx vitest run src/logic/pokeemerald/m4aParser.test.ts` passa 100%.

---

## Fase 2 — Extrator de Áudio no `map:import` & `.gitignore` (`feat/audio-extractor`)

- [x] **2.1 Testes unitários TDD do extrator de áudio (`scripts/pokeemerald/extractAudio.test.ts`, falhando)**
  - **Criar** `scripts/pokeemerald/extractAudio.test.ts`. Testar que:
    - `FRONTIER_MUSIC_TRACKS` lista exatamente as **8 faixas** (`mus_b_frontier` + as 7 instalações) e `FRONTIER_SFX_ENTRIES` lista os **7 SFX** (`se_select`, `se_click`, `se_failure`, `se_wall_hit`, `se_ledge`, `se_sudowoodo_shake`, `se_m_waterfall`) + os **2 cries** (`zigzagoon`, `sudowoodo`);
    - `extractBattleFrontierAudio(repoDir, outDir, publicBaseUrl)` (executado em diretório temporário quando `vendor/pokeemerald-expansion` estiver presente):
      - gera `audio-manifest.json` válido com todas as 8 músicas, 7 SFX e 2 cries;
      - resolve 100% dos voicegroups (incluindo `keysplits/*` e `drumsets/*`) e copia apenas os `.wav` referenciados para `outDir/samples/` e os 2 cries para `outDir/cries/`;
      - garante que `mus_b_frontier` possui eventos MIDI (> 500 eventos) e `loopEndSec > loopStartSec`.

- [x] **2.2 Implementar `scripts/pokeemerald/extractAudio.ts`, integrar no `import-battle-frontier.ts` e atualizar `.gitignore`**
  - **Criar** `scripts/pokeemerald/extractAudio.ts`:
    - exportar `FRONTIER_MUSIC_TRACKS`, `FRONTIER_SFX_ENTRIES`, `FRONTIER_CRY_ENTRIES` e `extractBattleFrontierAudio(repoDir, outAudioDir, publicBaseUrl)`;
    - carregar todos os voicegroups necessários (recursivamente resolvendo sub-voicegroups referenciados por `voice_keysplit` e `voice_keysplit_all` em `sound/voicegroups/`, `keysplits/` e `drumsets/`);
    - coletar somente os programas MIDI efetivamente usados por cada música/SFX (ou todos os usados pelos voicegroups ativos), copiar seus `.wav` para `public/audio/pokeemerald/samples/`, embutir as 32 amostras de cada `ProgrammableWaveData_*` usada no manifesto, copiar `zigzagoon.wav` e `sudowoodo.wav` para `public/audio/pokeemerald/cries/`, e escrever `public/audio/pokeemerald/audio-manifest.json`.
  - **Alterar** `scripts/import-battle-frontier.ts`:
    - chamar `extractBattleFrontierAudio(repoDir, resolve('public/audio/pokeemerald'), '/audio/pokeemerald')` durante o `npm run map:import` e logar o resumo (8 tracks, 7 SFX, 2 cries, N samples).
  - **Alterar** `.gitignore`:
    - adicionar `public/audio/pokeemerald/` logo abaixo de `public/sprites/pokeemerald/`.
  - **Executar** `npm run map:import` e verificar geração em `public/audio/pokeemerald/`.
  - **Como verificar:** `npx vitest run scripts/pokeemerald/extractAudio.test.ts` passa e `npm run map:import` gera `public/audio/pokeemerald/audio-manifest.json` + `.wav`s sem erros.

---

## Fase 3 — Sintetizador M4A, Sequenciador Lookahead & Motor de Áudio (`feat/audio-m4a-engine`)

- [x] **3.1 Testes unitários TDD do sequenciador e utilitários M4A (`src/audio/m4aSequencer.test.ts`, falhando)**
  - **Criar** `src/audio/m4aSequencer.test.ts`. Testar que:
    - `midiNoteToFreq(69)` retorna `440` e `computePlaybackRate(note, baseKey, bendSemitones, sampleRate, nativeSampleRate)` calcula corretamente razão de pitch para DirectSound;
    - `gbaEnvelopeToSeconds(attack, decay, sustain, release)` converte parâmetros `0..255` do GBA M4A para tempos seguros de envelope Web Audio (sem zeros negativos ou divisão por zero);
    - `resolveVoiceForNote(voicegroups, vgName, program, note)` resolve corretamente `directsound`, `square`, `wave`, `noise`, `keysplit` (escolhendo o sub-voice pela faixa de nota) e `drumset` (`keysplit_all`, usando a nota como índice no drumset);
    - `M4aSequencer` (com relógio e sink mockados) dispara eventos na janela de lookahead, respeita `loop: true` retornando de `loopEndSec` para `loopStartSec` mantendo o `intro` tocado 1 única vez, e para ao final quando `loop: false` (SFX).

- [x] **3.2 Implementar `src/audio/m4aSynth.ts` e `src/audio/m4aSequencer.ts`**
  - **Criar** `src/audio/m4aSynth.ts`:
    - exportar `midiNoteToFreq`, `computePlaybackRate`, `gbaEnvelopeToSeconds`, `resolveVoiceForNote` e classe `M4aSynthVoicePool`;
    - suportar reprodução em Web Audio de:
      - `directsound` (`AudioBufferSourceNode` + `loop`/`loopStart`/`loopEnd` + `playbackRate` + `StereoPannerNode` + envelope ADSR);
      - `square` (`OscillatorNode` com `PeriodicWave` cacheada para duty cycles `12.5%`, `25%`, `50%`, `75%`);
      - `wave` (`AudioBufferSourceNode` com buffer cíclico de 32 amostras GBA escalado pela frequência da nota);
      - `noise` (`AudioBufferSourceNode` com buffer LFSR 7-bit/15-bit cacheado);
    - suportar `noteOn`, `noteOff`, `setChannelVolume`, `setChannelExpression`, `setChannelPan`, `setChannelPitchBend` e `stopAll(fadeMs?)`.
  - **Criar** `src/audio/m4aSequencer.ts`:
    - exportar classe `M4aSequencer` com timer de lookahead (`intervalMs = 35`, `lookaheadSec = 0.14`) agendando eventos exatos no `AudioContext.currentTime`, tratando loop perfeito `intro → [ loopStartSec .. loopEndSec ]` para BGM e término automático (`onEnded`) para SFX one-shot.
  - **Como verificar:** `npx vitest run src/audio/m4aSequencer.test.ts` passa 100%.

- [x] **3.3 Implementar `src/audio/audioEngine.ts` e `src/state/audioStore.ts`**
  - **Criar** `src/audio/audioEngine.ts`:
    - singleton `audioEngine` gerenciando:
      - carregamento assíncrono e cache de `/audio/pokeemerald/audio-manifest.json` + decodificação lazy/cacheada de `AudioBuffer` dos `.wav` usados por cada música/SFX/cry;
      - criação segura do `AudioContext` no 1º gesto do usuário (`unlock()`), respeitando políticas de autoplay e sendo *no-op* seguro em ambientes sem Web Audio;
      - grafo de mixagem: `musicGain` + `sfxGain` → `DynamicsCompressorNode` suave → `masterGain` → `destination`;
      - `playMusic(trackId, { fadeMs })` com crossfade suave (~300ms) e loop infinito da faixa selecionada;
      - `playSfx(sfxId)` executando o `.mid` original em `M4aSequencer` one-shot (ou `AudioBufferSourceNode` direto para `zigzagoon-cry` e `sudowoodo-cry`), aplicando **ducking suave** em `musicGain` (~35% por ~850ms) ao tocar cries;
      - `setMuted`, `setMusicVolume`, `setSfxVolume`, `getDebugState()`.
  - **Criar** `src/state/audioStore.ts`:
    - store Zustand contendo `ready`, `unlocked`, `muted`, `musicVolume` (default `0.55`), `sfxVolume` (default `0.75`), `currentTrack: MusicTrackId` (default `'mus_b_frontier'`), `playing`, `tracks: MusicTrackMeta[]`;
    - ações: `bootstrap()`, `unlock()`, `setTrack(trackId)`, `setMuted(muted)`, `toggleMuted()`, `setMusicVolume(v)`, `setSfxVolume(v)`, `playSfx(id)`.
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam.

---

## Fase 4 — Integração no Gameplay, SFX Originais & Cries (`feat/audio-gameplay-hooks`)

- [x] **4.1 Expandir `GbaSfxId`, tocar `sudowoodo-cry` no ataque do Sudowoodo e migrar `src/audio/gbaSfx.ts`**
  - **Alterar** `src/logic/npcScripts.ts`:
    - expandir `GbaSfxId` com `'wall-hit' | 'ledge' | 'sudowoodo-cry'`;
    - no ramo `Yes` do script `BattleFrontier_OutsideEast_EventScript_Sudowoodo`, adicionar `{ type: 'sfx', sound: 'sudowoodo-cry' }` logo após a mensagem `gText_Sudowoodo_Attacked` (como no `scripts.inc` original linha 125).
  - **Alterar** `src/logic/npcScripts.test.ts`:
    - validar que o ramo `Yes` do Sudowoodo inclui `{ type: 'sfx', sound: 'sudowoodo-cry' }`.
  - **Alterar** `src/audio/gbaSfx.ts`:
    - manter as assinaturas `playGbaSfx`, `setGbaSfxEnabled`, `isGbaSfxEnabled` delegando ao `audioEngine` / `audioStore` (usando os `.mid` originais e cries `.wav` reais do `pokeemerald-expansion` quando carregados, com fallback silencioso seguro se ainda não desbloqueado).
  - **Como verificar:** `npx vitest run src/logic/npcScripts.test.ts` e `npm test` passam.

- [x] **4.2 Conectar `ledge`, `wall-hit` (com cooldown), desbloqueio no 1º gesto e sincronização com `interactionStore`**
  - **Alterar** `src/state/interactionStore.ts`:
    - delegar `soundEnabled` / `toggleSound()` / `setSoundEnabled()` ao `useAudioStore` (mantendo compatibilidade total com callers existentes).
  - **Alterar** `src/player/Player.tsx`:
    - disparar `useAudioStore.getState().unlock()` no primeiro gesto de teclado/ponteiro (`keydown`/`pointerdown` listener `once` no `window` em `App.tsx` ou `Player.tsx`);
    - ao executar `store.step(map, dir)`:
      - se moveu com `moveKind === 'jump'`, chamar `playGbaSfx('ledge')`;
      - se **não** moveu (`!moved`), chamar `playGbaSfx('wall-hit')` respeitando cooldown de `240ms` (`lastWallHitRef`) para não spammar ao segurar a seta.
  - **Alterar** `src/App.tsx`:
    - chamar `void useAudioStore.getState().bootstrap()` no mount e registrar listeners `once` de desbloqueio (`keydown`, `pointerdown`) para iniciar automaticamente a música `mus_b_frontier` no primeiro gesto do usuário.
  - **Como verificar:** `npm run lint`, `npm test` e `npm run build` passam.

---

## Fase 5 — Jukebox HD-2D, Controles no Leva, E2E no Chrome & Documentação (`feat/audio-ui-e2e`)

- [x] **5.1 Criar `src/ui/AudioControl.tsx`, atualizar `DialogueBox.tsx`, Leva (`visualControls.ts`) e `window.__game.audio()`**
  - **Criar** `src/ui/AudioControl.tsx`:
    - widget compacto HD-2D fixo no canto inferior esquerdo (`bottom: 16, left: 16, zIndex: 60`, totalmente livre do `Perf` e do `Leva`) com `data-testid="audio-control"`:
      - botão de mudo global (`data-testid="sound-toggle"`) exibindo `AUDIO ON` / `AUDIO OFF` (ou ícone de nota/som + rótulo claro);
      - seletor `<select data-testid="music-select">` estilizado com as **8 músicas oficiais** da Battle Frontier (`Battle Frontier`, `Battle Tower`, `Battle Dome`, `Battle Palace`, `Battle Arena`, `Battle Factory`, `Battle Pike`, `Battle Pyramid`), trocando a faixa imediatamente ao selecionar (e desbloqueando áudio no clique).
  - **Alterar** `src/ui/DialogueBox.tsx`:
    - remover o antigo botão `sound-toggle` (agora responsabilidade exclusiva do `AudioControl.tsx`).
  - **Alterar** `src/App.tsx`:
    - renderizar `<AudioControl />` junto a `<DialogueBox />`.
  - **Alterar** `src/scene/constants.ts`, `src/debug/visualControls.ts` e `src/player/Player.tsx`:
    - adicionar `musicVolume: 0.55`, `sfxVolume: 0.75` e `musicTrack: 'mus_b_frontier'` em `NPC_AUDIO_DEFAULTS` e na pasta `NPCs & Áudio` do Leva;
    - sincronizar `musicVolume`, `sfxVolume`, `musicTrack` e `soundEnabled` com `useAudioStore`.
  - **Alterar** `src/debug/exposeGameState.ts` e `src/global.d.ts`:
    - expor `audio: () => ({ ...useAudioStore.getState(), engine: audioEngine.getDebugState() })` em `window.__game`.
  - **Como verificar:** `npm run lint` e `npm run build` passam.

- [x] **5.2 Expandir `frontierIntegrity.test.ts` e adicionar suíte E2E de áudio/jukebox/SFX no Chrome**
  - **Alterar** `src/logic/frontierIntegrity.test.ts`:
    - validar `public/audio/pokeemerald/audio-manifest.json`:
      - contém todas as **8 faixas** de música (cada uma com eventos MIDI e `loopEndSec > loopStartSec`);
      - contém todos os **7 SFX** (`blip`, `select`, `cancel`, `wall-hit`, `ledge`, `sudowoodo-shake`, `water`);
      - contém os **2 cries** (`zigzagoon-cry`, `sudowoodo-cry`);
      - todos os arquivos `.wav` referenciados em `samples` e `cries` existem em `public/audio/pokeemerald/`.
  - **Alterar** `e2e/battle-frontier.spec.ts`:
    - atualizar o check de `sound-toggle` para validar o novo `AudioControl` (`audio-control`, `sound-toggle` alternando `AUDIO ON`/`AUDIO OFF`, `music-select` trocando de `mus_b_frontier` para `mus_b_tower` e `mus_b_pyramid` e refletindo em `window.__game.audio().currentTrack`);
    - validar que o manifesto carregou (`window.__game.audio().ready === true`), que o áudio desbloqueia no primeiro gesto (`unlocked === true`), que colidir com parede dispara `wall-hit`, pular ledge dispara `ledge`, e zero erros 404 em `/audio/pokeemerald/` e zero erros de console.
  - **Como verificar:** `npm test` e `npm run e2e` passam 100%.

- [x] **5.3 Atualizar `AGENTS.md` / `CLAUDE.md`, validação final completa e merge na release**
  - **Alterar** `AGENTS.md` e `CLAUDE.md`:
    - documentar o pipeline de extração de áudio GBA (`scripts/pokeemerald/extractAudio.ts`), parser M4A (`src/logic/pokeemerald/m4aParser.ts`), motor Web Audio (`src/audio/m4aSynth.ts`, `m4aSequencer.ts`, `audioEngine.ts`), store (`src/state/audioStore.ts`) e widget jukebox (`src/ui/AudioControl.tsx`).
  - **Rodar validação final:** `npm run lint`, `npm test`, `npm run build` e `npm run e2e`, além de abrir `http://localhost:4200` no Chrome para conferir auditiva e visualmente a música da Battle Frontier, troca de faixa na jukebox, pulo de ledge, batida em parede, diálogos, Zigzagoon e Sudowoodo!

---

## Registro de alterações

- **Fix pós-teste auditivo (estalos / notas mudas):**
  1. Corrigido o bug de envelope no lookahead em `src/audio/m4aSynth.ts`: `gainNode` inicializado em `0` em `t=0` e `releaseVoice` usando `computeEnvelopeGainAt()` analítico + `linearRampToValueAtTime` em `tOff` (eliminando picos instantâneos para `1.0` em notas mais curtas que o lookahead).
  2. Adicionado suporte ao offset inicial de drumsets (`voice_group <nome>, <offset>`, ex.: `frlg_drumset, 36`) em `src/logic/pokeemerald/m4aParser.ts`, `scripts/pokeemerald/extractAudio.ts` (`voicegroupOffsets`) e `resolveVoiceForNote`.
  3. Adicionado decodificador PCM WAV manual (`decodePcmWav`) em `src/logic/pokeemerald/m4aParser.ts` + `src/audio/audioEngine.ts` com escalonamento de taxa segura (`>= 16 kHz`) e compensação exata em `playbackRate`, corrigindo os 13 samples GBA com `sampleRate < 8000 Hz` (`1672–6689 Hz`).
