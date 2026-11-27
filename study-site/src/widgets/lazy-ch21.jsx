// lazy registrations for ch21 widgets (deferredWidget)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch21 = () => import('./ch21.jsx')
export const Ch21MethodRace = deferredWidget(ch21, 'Ch21MethodRace')
export const Ch21DualDecomp = deferredWidget(ch21, 'Ch21DualDecomp')
export const Ch21RhoResiduals = deferredWidget(ch21, 'Ch21RhoResiduals')
export const Ch21Consensus = deferredWidget(ch21, 'Ch21Consensus')
