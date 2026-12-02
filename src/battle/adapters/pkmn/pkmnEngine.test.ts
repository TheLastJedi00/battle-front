import { describeEngineContract } from '../../contract/engineContract'
import { PKMN_FIXTURE } from './fixture'
import { createPkmnEngine } from './index'

describeEngineContract('pkmn', createPkmnEngine, PKMN_FIXTURE)
