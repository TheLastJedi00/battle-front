import * as Comlink from 'comlink'
import type { BattleEngine } from '../ports'
import type { EngineKind } from '../registry'
import type { BattleWorkerApi } from './battle.worker'

export async function createWorkerEngine(
  kind?: EngineKind | string,
): Promise<{ engine: BattleEngine; terminate: () => void }> {
  const worker = new Worker(new URL('./battle.worker.ts', import.meta.url), {
    type: 'module',
  })
  const proxy = Comlink.wrap<BattleWorkerApi>(worker)
  await proxy.init(kind)

  const engine: BattleEngine = {
    start: (opts) => proxy.start(opts),
    request: (side) => proxy.request(side),
    choose: (side, choice) => proxy.choose(side, choice),
    dispose: () => proxy.dispose(),
  }

  return {
    engine,
    terminate: () => {
      proxy[Comlink.releaseProxy]()
      worker.terminate()
    },
  }
}
