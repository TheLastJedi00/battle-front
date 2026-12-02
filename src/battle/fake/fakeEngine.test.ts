import { describeEngineContract } from '../contract/engineContract'
import { createFakeEngine } from './fakeEngine'
import { FAKE_FIXTURE } from './fixture'

describeEngineContract('fake', createFakeEngine, FAKE_FIXTURE)
