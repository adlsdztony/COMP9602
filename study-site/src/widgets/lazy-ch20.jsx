// lazy registrations for ch20 widgets (deferredWidget)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch20 = () => import('./ch20.jsx')
export const Ch20PrimalMaster = deferredWidget(ch20, 'Ch20PrimalMaster')
export const Ch20DualConsensus = deferredWidget(ch20, 'Ch20DualConsensus')
export const Ch20Compare = deferredWidget(ch20, 'Ch20Compare')
export const Ch20Allocation = deferredWidget(ch20, 'Ch20Allocation')
export const Ch20Market = deferredWidget(ch20, 'Ch20Market')
export const Ch20RateControl = deferredWidget(ch20, 'Ch20RateControl')
