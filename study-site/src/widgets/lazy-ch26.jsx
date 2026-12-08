// lazy registrations for ch26 widgets (冲刺路线共用)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch26 = () => import('./ch26.jsx')
export const Ch26Checkpoint = deferredWidget(ch26, 'Ch26Checkpoint')
export const Ch26LPDualDrill = deferredWidget(ch26, 'Ch26LPDualDrill')
export const Ch26KKTDrill = deferredWidget(ch26, 'Ch26KKTDrill')
export const Ch26DualAscent1D = deferredWidget(ch26, 'Ch26DualAscent1D')
