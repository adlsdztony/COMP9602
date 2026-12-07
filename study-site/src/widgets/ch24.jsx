// 第 24 章（2024 真题精讲）交互组件
import { useMemo, useState, useEffect, useRef } from 'react'
import { Mafs, Plot, Point, Line, Polygon, Text, Theme, Vector, useMovablePoint } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, Tabs, M } from '../components/index.jsx'

const GR = '#1d1d1f', G2 = '#636366', G3 = '#aeaeb2', G4 = '#e5e5ea', OR = '#ff9500', RD = '#ff3b30', GN = '#34c759'

/* ---------- Q1：一族 slab 与一个超平面的交 ---------- */
export function Ch24SlabSet() {
  const [a, setA] = useState(-1)
  const [b, setB] = useState(1.5)
  const lo = Math.min(a, b), hi = Math.max(a, b)
  const xs = useMemo(() => {
    const k = 7, out = []
    for (let i = 0; i < k; i++) { const x = lo + ((hi - lo) * i) / (k - 1); if (Math.abs(x) > 1e-3) out.push(x) }
    return out
  }, [lo, hi])
  // 在直线 2c1+4c2=5 上参数化：c2 = s，c1 = (5-4s)/2，g(x) = 5x/2 + s(x^2-2x)
  const seg = useMemo(() => {
    let L = -Infinity, U = Infinity
    for (let i = 0; i <= 400; i++) {
      const x = lo + ((hi - lo) * i) / 400
      const k = x * x - 2 * x, c0 = 2.5 * x
      if (Math.abs(k) < 1e-9) { if (Math.abs(c0) > 10) { L = 1; U = 0 } continue }
      const s1 = (-10 - c0) / k, s2 = (10 - c0) / k
      L = Math.max(L, Math.min(s1, s2)); U = Math.min(U, Math.max(s1, s2))
    }
    return L <= U ? [L, U] : null
  }, [lo, hi])
  const P = (s) => [(5 - 4 * s) / 2, s]
  return (
    <Widget title="Q1 的几何：无穷多条 slab 与一个超平面的交" hint="横轴 c₁、纵轴 c₂（取 m=2）。灰色条带是 |c₁x+c₂x²| ≤ 10 对若干个 x 的 slab，灰线是超平面 g(2)=2c₁+4c₂=5。拖动 a、b：可行集始终是灰线上的一段（橙色），从不会“断成两截”——凸集的交还是凸集。">
      <Mafs viewBox={{ x: [-12, 12], y: [-8, 8] }} height={340} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        {xs.map((x, i) => (
          <Plot.Inequality key={i} y={{ '<=': (c1) => (10 - c1 * x) / (x * x), '>=': (c1) => (-10 - c1 * x) / (x * x) }} color={Theme.indigo} fillOpacity={0.07} strokeOpacity={0.25} />
        ))}
        <Plot.OfX y={(c1) => (5 - 2 * c1) / 4} color={Theme.blue} />
        {seg && <Line.Segment point1={P(Math.max(seg[0], -40))} point2={P(Math.min(seg[1], 40))} color={Theme.orange} weight={5} />}
      </Mafs>
      <div className="wrow">
        <Slider label="a" value={a} set={setA} min={-3} max={3} step={0.05} />
        <Slider label="b" value={b} set={setB} min={-3} max={3} step={0.05} />
      </div>
      <div className="wstat">
        <span className="chip info">x ∈ [{lo.toFixed(2)}, {hi.toFixed(2)}]</span>
        {seg ? <span className="chip good">可行的 c₂ ∈ [{seg[0].toFixed(2)}, {seg[1].toFixed(2)}]（一段区间 = 凸）</span> : <span className="chip bad">空集（空集也是凸集）</span>}
      </div>
    </Widget>
  )
}

/* ---------- Q2：加权 infimal convolution 与共轭 ---------- */
const f1 = (y) => y * y, f1s = (z) => (z * z) / 4
const f2 = (y) => Math.abs(y) + 0.5 * y * y, f2s = (z) => Math.max(Math.abs(z) - 1, 0) ** 2 / 2
function ternary(fn, l, r, it = 70) {
  for (let i = 0; i < it; i++) { const m1 = l + (r - l) / 3, m2 = r - (r - l) / 3; if (fn(m1) < fn(m2)) r = m2; else l = m1 }
  return (l + r) / 2
}
export function Ch24InfConv() {
  const [b1, setB1] = useState(0.7)
  const [b2, setB2] = useState(1.5)
  const [x0, setX0] = useState(1.5)
  const inner = (x) => (y1) => b1 * f1(y1) + b2 * f2((x - b1 * y1) / b2)
  const g = (x) => { const y = ternary(inner(x), -30, 30, 60); return inner(x)(y) }
  const y1s = ternary(inner(x0), -30, 30), y2s = (x0 - b1 * y1s) / b2
  const gstar = useMemo(() => {
    const out = []
    for (let i = 0; i <= 40; i++) {
      const z = -3 + (6 * i) / 40
      const xb = ternary((x) => -(z * x - g(x)), -25, 25, 50)
      out.push([z, z * xb - g(xb)])
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [b1, b2])
  const [tab, setTab] = useState('g')
  return (
    <Widget title="Q2：g 是怎么“拼”出来的，g* 为什么等于加权和" hint="取 n=1, k=2：f₁(y)=y²，f₂(y)=|y|+y²/2。左页：选一个 x，看最优拆分 b₁y₁+b₂y₂=x；右页：数值算出的 g*（点）与公式 b₁f₁*+b₂f₂*（橙线）完全重合。">
      <Tabs tabs={[{ value: 'g', label: 'g(x) 与最优拆分' }, { value: 's', label: 'g* 对照公式' }]} value={tab} set={setTab} />
      {tab === 'g' ? (
        <Mafs viewBox={{ x: [-4, 4], y: [-0.5, 5] }} height={300} preserveAspectRatio="contain">
          <Coordinates.Cartesian subdivisions={2} />
          <Plot.OfX y={g} color={Theme.blue} />
          <Plot.OfX y={(x) => b1 * f1(x / b1)} color={Theme.indigo} opacity={0.5} />
          <Plot.OfX y={(x) => b2 * f2(x / b2)} color={Theme.indigo} opacity={0.3} />
          <Point x={x0} y={g(x0)} color={Theme.orange} />
          <Text x={x0} y={g(x0)} attach="ne" size={13}>g(x)</Text>
        </Mafs>
      ) : (
        <Mafs viewBox={{ x: [-3, 3], y: [-0.3, 4] }} height={300} preserveAspectRatio="contain">
          <Coordinates.Cartesian subdivisions={2} />
          <Plot.OfX y={(z) => b1 * f1s(z) + b2 * f2s(z)} color={Theme.orange} weight={3} />
          {gstar.map(([z, v], i) => <Point key={i} x={z} y={v} color={Theme.blue} />)}
        </Mafs>
      )}
      <div className="wrow">
        <Slider label={<M>{'b_1'}</M>} value={b1} set={setB1} min={0.2} max={3} />
        <Slider label={<M>{'b_2'}</M>} value={b2} set={setB2} min={0.2} max={3} />
        {tab === 'g' && <Slider label="x" value={x0} set={setX0} min={-3.5} max={3.5} />}
      </div>
      <div className="wstat">
        {tab === 'g' ? (<>
          <span className="chip info">最优 y₁ = {y1s.toFixed(3)}, y₂ = {y2s.toFixed(3)}</span>
          <span className="chip info">b₁y₁+b₂y₂ = {(b1 * y1s + b2 * y2s).toFixed(3)} = x</span>
          <span className="chip good">g(x) = {g(x0).toFixed(3)}</span>
        </>) : (<span className="chip good">黑点（数值 sup）落在橙线（公式）上 ⇒ g* = b₁f₁* + b₂f₂*</span>)}
      </div>
    </Widget>
  )
}

/* ---------- Q3：超图划分 ---------- */
const HV = [[60, 70], [140, 45], [300, 45], [55, 175], [175, 145], [290, 170], [210, 215]]
const HE = [{ name: 'e₁', vs: [0, 1, 2] }, { name: 'e₂', vs: [1, 2] }, { name: 'e₃', vs: [2, 4, 5] }, { name: 'e₄', vs: [3] }]
const PCOL = [GR, OR, GN]
export function Ch24Hypergraph() {
  const [Mn, setMn] = useState(2)
  const [eps, setEps] = useState(0.5)
  const [s, setS] = useState([2, 1, 3, 5])
  const [asg, setAsg] = useState([0, 0, 1, 1, 1, 0, 1])
  const pairs = []
  HE.forEach((e, ei) => { for (let a = 0; a < e.vs.length; a++) for (let b = a + 1; b < e.vs.length; b++) pairs.push({ i: e.vs[a], j: e.vs[b], e: ei }) })
  const eval_ = (A) => {
    const sizes = Array.from({ length: Mn }, (_, m) => A.filter((x) => x === m).length)
    let ok = true
    for (let m = 0; m < Mn; m++) for (let k = 0; k < Mn; k++) if (m !== k && sizes[m] > (1 + eps) * sizes[k] + 1e-9) ok = false
    const cost = pairs.reduce((t, p) => t + (A[p.i] !== A[p.j] ? s[p.e] : 0), 0)
    return { sizes, ok, cost }
  }
  const A = asg.map((x) => Math.min(x, Mn - 1))
  const cur = eval_(A)
  const best = () => {
    let bc = Infinity, bA = null
    const rec = (i, arr) => {
      if (i === 7) { const r = eval_(arr); if (r.ok && r.cost < bc) { bc = r.cost; bA = arr.slice() } return }
      for (let m = 0; m < Mn; m++) { arr.push(m); rec(i + 1, arr); arr.pop() }
    }
    rec(0, [])
    if (bA) setAsg(bA)
  }
  return (
    <Widget title="Q3：点一下顶点就换分区，看跨分区流量与平衡约束" hint="每条超边 e 内的每一对顶点之间有流量 sₑ（细线）。两端在不同分区时线变红，计入目标函数——这正是 z_{ijmm'}=1 的情形。试试找到更小的跨分区流量，再按“穷举最优”对照。">
      <svg viewBox="0 0 360 250" style={{ width: '100%', maxWidth: 520, display: 'block', margin: '0 auto' }}>
        {pairs.map((p, k) => {
          const cross = A[p.i] !== A[p.j]
          return <line key={k} x1={HV[p.i][0]} y1={HV[p.i][1]} x2={HV[p.j][0]} y2={HV[p.j][1]} stroke={cross ? RD : G3} strokeWidth={cross ? 2.5 : 1.5} strokeDasharray={p.e === 1 ? '5 3' : undefined} />
        })}
        {HV.map(([x, y], i) => (
          <g key={i} onClick={() => setAsg(A.map((v, k) => (k === i ? (v + 1) % Mn : v)))} style={{ cursor: 'pointer' }}>
            <circle cx={x} cy={y} r={15} fill={PCOL[A[i]]} />
            <text x={x} y={y + 4.5} textAnchor="middle" fontSize="13" fill="#fff">v{i + 1}</text>
          </g>
        ))}
        <text x={95} y={40} fontSize="12" fill={G2}>e₁</text><text x={225} y={35} fontSize="12" fill={G2}>e₂（虚线）</text>
        <text x={250} y={115} fontSize="12" fill={G2}>e₃</text><text x={30} y={210} fontSize="12" fill={G2}>e₄（单点，无流量）</text>
      </svg>
      <div className="wrow">
        <Tabs tabs={[{ value: 2, label: 'M = 2' }, { value: 3, label: 'M = 3' }]} value={Mn} set={setMn} />
        <Slider label="ε" value={eps} set={setEps} min={0} max={1.5} step={0.05} />
      </div>
      <div className="wrow">
        {s.map((v, k) => <Slider key={k} label={`s${k + 1}`} value={v} set={(nv) => setS(s.map((w, j) => (j === k ? nv : w)))} min={0} max={6} step={1} fmt={(x) => x.toFixed(0)} />)}
      </div>
      <div className="wstat">
        <span className="chip info">各分区顶点数 = [{cur.sizes.join(', ')}]</span>
        <span className={`chip ${cur.ok ? 'good' : 'bad'}`}>{cur.ok ? '满足' : '违反'} |V_m| ≤ (1+ε)|V_m′|</span>
        <span className="chip info">跨分区流量 = {cur.cost}</span>
        <button className="wbtn primary" onClick={best}>穷举最优</button>
      </div>
    </Widget>
  )
}

/* ---------- Q4：log-sum-exp 的梯度 = softmax 加权平均 ---------- */
export function Ch24Softmax() {
  const a1 = useMovablePoint([2, 0.5], { color: Theme.blue })
  const a2 = useMovablePoint([-1, 2], { color: Theme.blue })
  const a3 = useMovablePoint([-1.5, -1.5], { color: Theme.blue })
  const x = useMovablePoint([0.6, 0.3], { color: Theme.orange })
  const as = [a1.point, a2.point, a3.point]
  const e = as.map((a) => Math.exp(a[0] * x.x + a[1] * x.y))
  const S = e.reduce((p, q) => p + q, 0)
  const w = e.map((v) => v / S)
  const gr = [0, 1].map((k) => as.reduce((t, a, m) => t + w[m] * a[k], 0))
  return (
    <Widget title="Q4：∇ log Σ exp(aₘᵀx+bₘ) = Σ wₘ aₘ" hint="灰点是 a₁,a₂,a₃（取 bₘ=0），橙点是 x。拖动 x：权重 wₘ（softmax）随之变化，梯度（橙色箭头的终点）始终落在三角形（aₘ 的凸包）里。x 往某个 aₘ 方向走远，梯度就被“吸”到那个 aₘ 上。">
      <Mafs viewBox={{ x: [-3.5, 3.5], y: [-2.5, 2.5] }} height={320} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Polygon points={as} color={Theme.indigo} fillOpacity={0.08} />
        <Vector tail={[0, 0]} tip={gr} color={Theme.orange} />
        {as.map((a, m) => <Text key={m} x={a[0]} y={a[1]} attach="s" size={13}>{`a${m + 1}  w=${w[m].toFixed(2)}`}</Text>)}
        <Text x={x.x} y={x.y} attach="ne" size={13}>x</Text>
        {a1.element}{a2.element}{a3.element}{x.element}
      </Mafs>
      <div className="wstat">
        {w.map((v, m) => <span key={m} className="chip info">w{m + 1} = {v.toFixed(3)}</span>)}
        <span className="chip good">Σw = 1，梯度 = ({gr[0].toFixed(2)}, {gr[1].toFixed(2)})</span>
      </div>
    </Widget>
  )
}

/* ---------- Q5：对偶投影次梯度求 ℓ1 球上的投影 ---------- */
const soft = (a, t) => Math.sign(a) * Math.max(Math.abs(a) - t, 0)
export function Ch24L1Dual() {
  const A = useMovablePoint([2.4, 1.1], { color: Theme.blue })
  const [c, setC] = useState(1.5)
  const [alpha, setAlpha] = useState(0.6)
  const [hist, setHist] = useState([0])
  const [run, setRun] = useState(false)
  const timer = useRef(null)
  const a = [A.x, A.y]
  const xOf = (lam) => a.map((ai) => soft(ai, lam / 2))
  const step = (h) => {
    const lam = h[h.length - 1]; const x = xOf(lam)
    const viol = Math.abs(x[0]) + Math.abs(x[1]) - c
    return [...h, Math.max(0, lam + (alpha / Math.sqrt(h.length)) * viol)]
  }
  useEffect(() => { setHist([0]) }, [A.x, A.y, c, alpha])
  useEffect(() => {
    if (!run) return
    timer.current = setInterval(() => setHist((h) => (h.length > 80 ? h : step(h))), 180)
    return () => clearInterval(timer.current)
  })
  const lam = hist[hist.length - 1], x = xOf(lam)
  const l1 = Math.abs(x[0]) + Math.abs(x[1])
  // 精确投影（用于对照）
  const exact = (() => {
    if (Math.abs(a[0]) + Math.abs(a[1]) <= c) return { x: a, lam: 0 }
    let lo = 0, hi = 4 * (Math.abs(a[0]) + Math.abs(a[1]))
    for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; const v = Math.abs(soft(a[0], m / 2)) + Math.abs(soft(a[1], m / 2)); if (v > c) lo = m; else hi = m }
    return { x: xOf(hi), lam: hi }
  })()
  const path = hist.map((l) => xOf(l))
  return (
    <Widget title="Q5：对偶投影次梯度法——λ 是“价格”，x(λ) 是软阈值" hint="灰点是 a（可拖动），菱形是 ‖x‖₁ ≤ c。每一步：先用当前 λ 算 x = soft(a, λ/2)，再 λ ← (λ + αₖ(‖x‖₁ − c))₊。按“单步/自动”，看橙点沿路径走到菱形边界上的投影点。">
      <Mafs viewBox={{ x: [-3.5, 3.5], y: [-2.5, 2.5] }} height={320} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Polygon points={[[c, 0], [0, c], [-c, 0], [0, -c]]} color={Theme.indigo} fillOpacity={0.1} />
        {path.length > 1 && path.slice(1).map((p, i) => <Line.Segment key={i} point1={path[i]} point2={p} color={Theme.orange} opacity={0.6} />)}
        <Point x={exact.x[0]} y={exact.x[1]} color={Theme.green} />
        <Point x={x[0]} y={x[1]} color={Theme.orange} />
        <Text x={A.x} y={A.y} attach="ne" size={13}>a</Text>
        {A.element}
      </Mafs>
      <div className="wrow">
        <Slider label="c" value={c} set={setC} min={0.3} max={3} />
        <Slider label="α" value={alpha} set={setAlpha} min={0.05} max={2} />
      </div>
      <div className="wrow">
        <button className="wbtn" onClick={() => setHist((h) => step(h))}>单步</button>
        <button className="wbtn primary" onClick={() => setRun(!run)}>{run ? '暂停' : '自动'}</button>
        <button className="wbtn" onClick={() => { setRun(false); setHist([0]) }}>重置</button>
      </div>
      <div className="wstat">
        <span className="chip info">k = {hist.length - 1}</span>
        <span className="chip info">λ = {lam.toFixed(3)}（最优 λ* = {exact.lam.toFixed(3)}）</span>
        <span className={`chip ${l1 - c > 1e-3 ? 'bad' : 'good'}`}>‖x‖₁ − c = {(l1 - c).toFixed(3)}</span>
        <span className="chip good">绿点 = 精确投影 x*</span>
      </div>
    </Widget>
  )
}
