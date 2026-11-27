// lazy registrations for ch23 widgets (deferredWidget)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch23 = () => import('./ch23.jsx')
export const Ch23Countdown = deferredWidget(ch23, 'Ch23Countdown')
export const Ch23Checklist = deferredWidget(ch23, 'Ch23Checklist')
export const Ch23Drill = deferredWidget(ch23, 'Ch23Drill')
