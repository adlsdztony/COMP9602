// lazy registrations for ch25 widgets (deferredWidget)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch25 = () => import('./ch25.jsx')
export const Ch25Perspective = deferredWidget(ch25, 'Ch25Perspective')
export const Ch25LogConcave = deferredWidget(ch25, 'Ch25LogConcave')
export const Ch25Placement = deferredWidget(ch25, 'Ch25Placement')
export const Ch25DualBound = deferredWidget(ch25, 'Ch25DualBound')
export const Ch25DualDecomp = deferredWidget(ch25, 'Ch25DualDecomp')
