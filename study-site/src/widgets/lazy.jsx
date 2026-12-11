import { deferredWidget } from '../components/DeferredWidget.jsx'

const ch00 = () => import('./ch00.jsx')
export const Ch00InnerProduct = deferredWidget(ch00, 'Ch00InnerProduct')
export const Ch00NormBall = deferredWidget(ch00, 'Ch00NormBall')
export const Ch00MatVec = deferredWidget(ch00, 'Ch00MatVec')
export const Ch00Quadratic = deferredWidget(ch00, 'Ch00Quadratic')
export const Ch00Hyperplane = deferredWidget(ch00, 'Ch00Hyperplane')
export const Ch00Gradient = deferredWidget(ch00, 'Ch00Gradient')
export const Ch00Taylor = deferredWidget(ch00, 'Ch00Taylor')

const ch01 = () => import('./ch01.jsx')
export const Ch01DietLP = deferredWidget(ch01, 'Ch01DietLP')
export const Ch01Jensen = deferredWidget(ch01, 'Ch01Jensen')
export const Ch01MaxFlow = deferredWidget(ch01, 'Ch01MaxFlow')
export const Ch01LeastSquares = deferredWidget(ch01, 'Ch01LeastSquares')
export const Ch01LocalMin = deferredWidget(ch01, 'Ch01LocalMin')

const ch02 = () => import('./ch02.jsx')
export const Ch02Combos = deferredWidget(ch02, 'Ch02Combos')
export const Ch02ConvexTest = deferredWidget(ch02, 'Ch02ConvexTest')
export const Ch02Hull = deferredWidget(ch02, 'Ch02Hull')
export const Ch02Ellipsoid = deferredWidget(ch02, 'Ch02Ellipsoid')
export const Ch02NormBall = deferredWidget(ch02, 'Ch02NormBall')
export const Ch02Intersection = deferredWidget(ch02, 'Ch02Intersection')
export const Ch02MatrixOrder = deferredWidget(ch02, 'Ch02MatrixOrder')
export const Ch02Separating = deferredWidget(ch02, 'Ch02Separating')

const ch03 = () => import('./ch03.jsx')
export const Ch03Jensen = deferredWidget(ch03, 'Ch03Jensen')
export const Ch03Tangent = deferredWidget(ch03, 'Ch03Tangent')
export const Ch03EpiSublevel = deferredWidget(ch03, 'Ch03EpiSublevel')
export const Ch03PointwiseMax = deferredWidget(ch03, 'Ch03PointwiseMax')
export const Ch03Composition = deferredWidget(ch03, 'Ch03Composition')
export const Ch03Conjugate = deferredWidget(ch03, 'Ch03Conjugate')

const ch04 = () => import('./ch04.jsx')
export const Ch04OptimalValue = deferredWidget(ch04, 'Ch04OptimalValue')
export const Ch04LocalGlobal = deferredWidget(ch04, 'Ch04LocalGlobal')
export const Ch04OptimalityCondition = deferredWidget(ch04, 'Ch04OptimalityCondition')
export const Ch04Eliminate = deferredWidget(ch04, 'Ch04Eliminate')
export const Ch04Transforms = deferredWidget(ch04, 'Ch04Transforms')

const ch05 = () => import('./ch05.jsx')
export const Ch05Bisection = deferredWidget(ch05, 'Ch05Bisection')
export const Ch05LP2D = deferredWidget(ch05, 'Ch05LP2D')
export const Ch05Chebyshev = deferredWidget(ch05, 'Ch05Chebyshev')
export const Ch05PiecewiseLinear = deferredWidget(ch05, 'Ch05PiecewiseLinear')

const ch06 = () => import('./ch06.jsx')
export const Ch06ILP = deferredWidget(ch06, 'Ch06ILP')
export const Ch06VertexCover = deferredWidget(ch06, 'Ch06VertexCover')
export const Ch06QP = deferredWidget(ch06, 'Ch06QP')
export const Ch06SOC = deferredWidget(ch06, 'Ch06SOC')
export const Ch06Robust = deferredWidget(ch06, 'Ch06Robust')
export const Ch06GP = deferredWidget(ch06, 'Ch06GP')
export const Ch06Pareto = deferredWidget(ch06, 'Ch06Pareto')
export const Ch06Hierarchy = deferredWidget(ch06, 'Ch06Hierarchy')

const ch07 = () => import('./ch07.jsx')
export const Ch07LagrangianSlider = deferredWidget(ch07, 'Ch07LagrangianSlider')
export const Ch07ConcaveEnvelope = deferredWidget(ch07, 'Ch07ConcaveEnvelope')
export const Ch07QuadDual = deferredWidget(ch07, 'Ch07QuadDual')
export const Ch07MaxCut = deferredWidget(ch07, 'Ch07MaxCut')

const ch08 = () => import('./ch08.jsx')
export const Ch08Geometry = deferredWidget(ch08, 'Ch08Geometry')
export const Ch08LPPair = deferredWidget(ch08, 'Ch08LPPair')
export const Ch08Slater = deferredWidget(ch08, 'Ch08Slater')
export const Ch08Game = deferredWidget(ch08, 'Ch08Game')

const ch09 = () => import('./ch09.jsx')
export const Ch09KKTGeometry = deferredWidget(ch09, 'Ch09KKTGeometry')
export const Ch09CompSlack = deferredWidget(ch09, 'Ch09CompSlack')
export const Ch09DualRecover = deferredWidget(ch09, 'Ch09DualRecover')
export const Ch09WaterFilling = deferredWidget(ch09, 'Ch09WaterFilling')

const ch10 = () => import('./ch10.jsx')
export const Ch10Perturb = deferredWidget(ch10, 'Ch10Perturb')
export const Ch10ShadowPrice = deferredWidget(ch10, 'Ch10ShadowPrice')
export const Ch10BoxDual = deferredWidget(ch10, 'Ch10BoxDual')
export const Ch10PartialDual = deferredWidget(ch10, 'Ch10PartialDual')

const ch11 = () => import('./ch11.jsx')
export const Ch11GradientDescent = deferredWidget(ch11, 'Ch11GradientDescent')
export const Ch11Backtracking = deferredWidget(ch11, 'Ch11Backtracking')
export const Ch11SteepestNorms = deferredWidget(ch11, 'Ch11SteepestNorms')
export const Ch11Newton1D = deferredWidget(ch11, 'Ch11Newton1D')
export const Ch11NewtonVsGD = deferredWidget(ch11, 'Ch11NewtonVsGD')

const ch12 = () => import('./ch12.jsx')
export const Ch12EqualityNewton = deferredWidget(ch12, 'Ch12EqualityNewton')
export const Ch12InfeasibleNewton = deferredWidget(ch12, 'Ch12InfeasibleNewton')
export const Ch12Elimination = deferredWidget(ch12, 'Ch12Elimination')

const ch13 = () => import('./ch13.jsx')
export const Ch13LogBarrier = deferredWidget(ch13, 'Ch13LogBarrier')
export const Ch13CentralPath = deferredWidget(ch13, 'Ch13CentralPath')
export const Ch13BarrierMethod = deferredWidget(ch13, 'Ch13BarrierMethod')
export const Ch13PhaseI = deferredWidget(ch13, 'Ch13PhaseI')

const ch14 = () => import('./ch14.jsx')
export const Ch14SupportLines = deferredWidget(ch14, 'Ch14SupportLines')
export const Ch14SubgradMethod = deferredWidget(ch14, 'Ch14SubgradMethod')
export const Ch14Projected = deferredWidget(ch14, 'Ch14Projected')
export const Ch14Subdiff2D = deferredWidget(ch14, 'Ch14Subdiff2D')

const ch15 = () => import('./ch15.jsx')
export const Ch15CuttingPlane = deferredWidget(ch15, 'Ch15CuttingPlane')
export const Ch15Ellipsoid = deferredWidget(ch15, 'Ch15Ellipsoid')
export const Ch15Bisection = deferredWidget(ch15, 'Ch15Bisection')
export const Ch15VolumeRace = deferredWidget(ch15, 'Ch15VolumeRace')

const ch16 = () => import('./ch16.jsx')
export const Ch16SetCheck = deferredWidget(ch16, 'Ch16SetCheck')
export const Ch16QPDual = deferredWidget(ch16, 'Ch16QPDual')

const ch17 = () => import('./ch17.jsx')
export const Ch17ConvexityDrill = deferredWidget(ch17, 'Ch17ConvexityDrill')
export const Ch17RateCompare = deferredWidget(ch17, 'Ch17RateCompare')

export * from './lazy-ch20.jsx'
export * from './lazy-ch21.jsx'
export * from './lazy-ch22.jsx'
export * from './lazy-ch23.jsx'
export * from './lazy-ch24.jsx'
export * from './lazy-ch25.jsx'
export * from './lazy-ch26.jsx'
export * from './lazy-ch33.jsx'
