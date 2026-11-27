// lazy registrations for ch22 widgets (deferredWidget)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch22 = () => import('./ch22.jsx')
export const Ch22BranchBound = deferredWidget(ch22, 'Ch22BranchBound')
export const Ch22LocalSearch = deferredWidget(ch22, 'Ch22LocalSearch')
export const Ch22SCP = deferredWidget(ch22, 'Ch22SCP')
