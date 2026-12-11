// lazy registrations for ch33 widgets (专题：对偶函数全题型)
import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch33 = () => import('./ch33.jsx')
export const Ch33InfLab = deferredWidget(ch33, 'Ch33InfLab')
export const Ch33TypeQuiz = deferredWidget(ch33, 'Ch33TypeQuiz')
export const Ch33DualLab = deferredWidget(ch33, 'Ch33DualLab')
