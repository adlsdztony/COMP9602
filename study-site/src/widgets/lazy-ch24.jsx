// lazy registrations for ch24 widgets (deferredWidget)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch24 = () => import('./ch24.jsx')
export const Ch24SlabSet = deferredWidget(ch24, 'Ch24SlabSet')
export const Ch24InfConv = deferredWidget(ch24, 'Ch24InfConv')
export const Ch24Hypergraph = deferredWidget(ch24, 'Ch24Hypergraph')
export const Ch24Softmax = deferredWidget(ch24, 'Ch24Softmax')
export const Ch24L1Dual = deferredWidget(ch24, 'Ch24L1Dual')
