import { compareSettings } from './comparison'

self.onmessage = () => self.postMessage(compareSettings())
