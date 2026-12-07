// 第 25 章（2023 真题精讲）交互组件
import { useMemo, useState } from 'react'
import { Mafs, Plot, Point, Line, Polygon, Circle, Text, Theme, useMovablePoint } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, Tabs, M } from '../components/index.jsx'

const GR = '#1d1d1f', G2 = '#636366', G3 = '#aeaeb2', G4 = '#e5e5ea', OR = '#ff9500', RD = '#ff3b30', GN = '#34c759'

function Spark({ data, ref0, h = 90, label }) {
  const W = 520
  const all = ref0 != null ? [...data, ref0] : data
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1
  const X = (i) => (i / Math.max(data.length - 1, 1)) * (W - 10) + 5
  const Y = (v) => h - 6 - ((v - lo) / span) * (h - 14)
  return (
    <svg viewBox={`0 0 ${W} ${h}`} style={{ width: '100%', display: 'block' }}>
      {ref0 != null && <line x1={0} x2={W} y1={Y(ref0)} y2={Y(ref0)} stroke={GN} strokeDasharray="4 3" />}
      <polyline fill="none" stroke={OR} strokeWidth={2} points={data.map((v, i) => `${X(i)},${Y(v)}`).join(' ')} />
      {label && <text x={8} y={14} fontSize="12" fill={G2}>{label}</text>}
    </svg>
  )
}

/* ---------- Q1：透视像 S = ∪_t S_t ---------- */
export function Ch25Perspective() {
  const z = useMovablePoint([0.4, -0.5], { color: Theme.orange })
  const [t, setT] = useState(3)
  const lhs = Math.exp(t * (z.x - 1)) + Math.exp(t * (z.y - 1))
  const curve = (x) => (x < 1 ? Math.max(1 + Math.log(Math.max(1 - Math.exp(t * (x - 1)), 1e-300)) / t, -100) : -100)
  const inS = z.x < 1 && z.y < 1
  let tNeed = null
  if (inS) { for (let k = 1; k <= 4000; k++) { const tt = k * 0.01; if (Math.exp(tt * (z.x - 1)) + Math.exp(tt * (z.y - 1)) <= 1) { tNeed = tt; break } } }
  return (
    <Widget title="Q1：S 是一族“越长越大”的凸集的并" hint="取 n=2。对固定的 t，S_t = { z : e^{t(z₁−1)} + e^{t(z₂−1)} ≤ 1 } 是橙线左下方的凸区域；t 越大它越接近灰色的直角区域 {z₁<1, z₂<1}。拖动橙点 z、滑动 t：只要 z 在灰色区域里，总能找到足够大的 t 把它“装进去”。">
      <Mafs viewBox={{ x: [-3, 2], y: [-3, 2] }} height={320} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Polygon points={[[1, 1], [1, -10], [-10, -10], [-10, 1]]} color={Theme.indigo} fillOpacity={0.08} strokeOpacity={0.4} />
        <Plot.Inequality y={{ '<=': curve }} color={Theme.orange} fillOpacity={0.12} />
        <Point x={z.x} y={z.y} color={Theme.orange} />
        {z.element}
      </Mafs>
      <div className="wrow"><Slider label="t" value={t} set={setT} min={0.2} max={30} step={0.1} /></div>
      <div className="wstat">
        <span className="chip info">e^(t(z₁−1)) + e^(t(z₂−1)) = {lhs.toFixed(3)}</span>
        <span className={`chip ${lhs <= 1 ? 'good' : 'bad'}`}>{lhs <= 1 ? 'z ∈ S_t' : 'z ∉ S_t'}</span>
        <span className={`chip ${inS ? 'good' : 'bad'}`}>{inS ? `z ∈ S（t ≥ ${tNeed ? tNeed.toFixed(2) : '>40'} 即可）` : 'z ∉ S：某个 zᵢ ≥ 1，t 再大也不行'}</span>
      </div>
    </Widget>
  )
}

/* ---------- Q2：log-concave 密度与其 CDF ---------- */
const SQ2PI = Math.sqrt(2 * Math.PI)
function erf(x) { // Abramowitz-Stegun 7.1.26
  const s = Math.sign(x); x = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * x)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return s * y
}
const DENS = {
  gauss: { name: '正态 Gaussian', f: (x) => Math.exp(-x * x / 2) / SQ2PI, fp: (x) => -x * Math.exp(-x * x / 2) / SQ2PI, F: (x) => 0.5 * (1 + erf(x / Math.SQRT2)), lc: true },
  logistic: { name: '逻辑 Logistic', f: (x) => Math.exp(-x) / (1 + Math.exp(-x)) ** 2, fp: (x) => Math.exp(-x) * (Math.exp(-x) - 1) / (1 + Math.exp(-x)) ** 3, F: (x) => 1 / (1 + Math.exp(-x)), lc: true },
  cauchy: { name: '柯西 Cauchy', f: (x) => 1 / (Math.PI * (1 + x * x)), fp: (x) => -2 * x / (Math.PI * (1 + x * x) ** 2), F: (x) => 0.5 + Math.atan(x) / Math.PI, lc: false },
}
export function Ch25LogConcave() {
  const [k, setK] = useState('gauss')
  const [x0, setX0] = useState(-1.5)
  const [view, setView] = useState('ratio')
  const D = DENS[k]
  const r = (x) => D.fp(x) / D.f(x)
  const q = (x) => D.fp(x) * D.F(x) - D.f(x) ** 2
  const scale = 20
  return (
    <Widget title="Q2：f′/f 是否单调下降？f′F − f² 是否 ≤ 0？" hint="“f′/f”页：画的是 (log f)′ = f′/f，log-concave ⇔ 它单调不增。“f′F − f²”页：放大 20 倍画出 f′F − f²，F log-concave ⇔ 它处处 ≤ 0。切到 Cauchy 看看两条都失败的样子；移动 x，观察 (c) 中关键不等式 (f′/f)·F ≤ f。">
      <Tabs tabs={Object.entries(DENS).map(([v, d]) => ({ value: v, label: d.name }))} value={k} set={setK} />
      <Tabs tabs={[{ value: 'ratio', label: 'f′/f' }, { value: 'q', label: 'f′F − f²（×20）' }]} value={view} set={setView} />
      <Mafs viewBox={{ x: [-6, 6], y: view === 'ratio' ? [-3, 3] : [-1.2, 1.2] }} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        {view === 'ratio' ? <Plot.OfX y={r} color={Theme.blue} /> : <Plot.OfX y={(x) => scale * q(x)} color={Theme.blue} />}
        <Plot.OfX y={(x) => D.f(x) * 2} color={Theme.indigo} opacity={0.35} />
        <Point x={x0} y={view === 'ratio' ? r(x0) : scale * q(x0)} color={Theme.orange} />
      </Mafs>
      <div className="wrow"><Slider label="x" value={x0} set={setX0} min={-6} max={6} /></div>
      <div className="wstat">
        <span className="chip info">f′/f = {r(x0).toFixed(3)}</span>
        <span className="chip info">(f′/f)·F = {(r(x0) * D.F(x0)).toFixed(4)}</span>
        <span className="chip info">f = {D.f(x0).toFixed(4)}</span>
        <span className={`chip ${q(x0) <= 1e-12 ? 'good' : 'bad'}`}>f′F − f² = {q(x0).toExponential(2)}</span>
        <span className={`chip ${D.lc ? 'good' : 'bad'}`}>{D.lc ? 'f log-concave ⇒ F log-concave' : 'f 不是 log-concave，F 也不是'}</span>
      </div>
    </Widget>
  )
}

/* ---------- Q3：任务放置 ---------- */
const SV = [[60, 80], [200, 50], [330, 110], [250, 210], [110, 195]]
const SE = [[0, 1, 2], [0, 4, 1], [2, 0, 3], [1, 2, 2], [1, 4, 1], [4, 1, 1], [3, 1, 2], [4, 3, 1], [4, 2, 4], [3, 2, 1]] // [from, to, C]
const FCAP = 6
const TASKS = [{ r: 2 }, { r: 3 }, { r: 2 }, { r: 3 }]
const TEDGES = [[0, 1, 3], [0, 2, 2], [1, 3, 2], [2, 3, 4]] // [i, i', f]
const RCAP = [5, 4, 5, 4, 5], PRICE = [3, 1, 2, 2, 1]
function shortest(src, dst) {
  const n = SV.length, d = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = Array(n).fill(false)
  d[src] = 0
  for (let it = 0; it < n; it++) {
    let u = -1
    for (let v = 0; v < n; v++) if (!done[v] && (u < 0 || d[v] < d[u])) u = v
    if (u < 0 || d[u] === Infinity) break
    done[u] = true
    SE.forEach(([a, b, c], k) => { if (a === u && d[u] + c < d[b]) { d[b] = d[u] + c; prev[b] = k } })
  }
  const path = []
  let v = dst
  while (v !== src && prev[v] >= 0) { path.unshift(prev[v]); v = SE[prev[v]][0] }
  return { cost: d[dst], path: v === src ? path : null }
}
function placeCost(A) {
  const load = Array(5).fill(0)
  A.forEach((j, i) => { load[j] += TASKS[i].r })
  const res = A.reduce((t, j, i) => t + PRICE[j] * TASKS[i].r, 0)
  const linkLoad = Array(SE.length).fill(0)
  let flow = 0
  const routes = TEDGES.map(([i, i2, f]) => {
    const sp = shortest(A[i], A[i2])
    if (sp.path) { sp.path.forEach((k) => { linkLoad[k] += f }); flow += f * sp.cost }
    return { ...sp, f }
  })
  const srvOk = load.every((l, j) => l <= RCAP[j])
  const lnkOk = linkLoad.every((l) => l <= FCAP)
  return { load, res, flow, routes, linkLoad, srvOk, lnkOk, total: res + flow }
}
export function Ch25Placement() {
  const [A, setA] = useState([0, 1, 4, 2])
  const R = placeCost(A)
  const best = () => {
    let bc = Infinity, bA = null
    for (let a = 0; a < 625; a++) {
      const arr = [a % 5, Math.floor(a / 5) % 5, Math.floor(a / 25) % 5, Math.floor(a / 125) % 5]
      const r = placeCost(arr)
      if (r.srvOk && r.lnkOk && r.total < bc) { bc = r.total; bA = arr }
    }
    if (bA) setA(bA)
  }
  const used = new Set(R.routes.flatMap((r) => r.path || []))
  return (
    <Widget title="Q3：先选 x（放哪台服务器），路径 y 随之确定，再看代价与容量" hint="自编小例子（不是原题图的数据）：4 个任务 t₁→t₂, t₁→t₃, t₂→t₄, t₃→t₄；5 台服务器，边上数字是单位流量代价 C。用下拉框给每个任务选服务器：资源代价 = Σ Pⱼ rᵢ，流量代价 = Σ f × 路径代价。橙色边是被使用的链路。“穷举最优”在所有 5⁴ 种放置里取最便宜且不超容量的（每条流走最短路）。">
      <svg viewBox="0 0 400 250" style={{ width: '100%', maxWidth: 560, display: 'block', margin: '0 auto' }}>
        <defs>
          <marker id="ar25" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={G2} /></marker>
          <marker id="ar25o" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={OR} /></marker>
        </defs>
        {SE.map(([a, b, c], k) => {
          const [x1, y1] = SV[a], [x2, y2] = SV[b]
          const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * 5, ny = dx / L * 5
          const sx = x1 + dx / L * 18 + nx, sy = y1 + dy / L * 18 + ny, ex = x2 - dx / L * 18 + nx, ey = y2 - dy / L * 18 + ny
          const on = used.has(k)
          return (<g key={k}>
            <line x1={sx} y1={sy} x2={ex} y2={ey} stroke={on ? OR : G3} strokeWidth={on ? 2.6 : 1.3} markerEnd={`url(#${on ? 'ar25o' : 'ar25'})`} />
            <text x={(sx + ex) / 2 + nx * 1.8} y={(sy + ey) / 2 + ny * 1.8 + 4} fontSize="10" fill={G2} textAnchor="middle">{c}</text>
          </g>)
        })}
        {SV.map(([x, y], j) => (
          <g key={j}>
            <circle cx={x} cy={y} r={16} fill={R.load[j] > RCAP[j] ? RD : GR} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fill="#fff">v{j + 1}</text>
            <text x={x} y={y < 100 ? y - 22 : y + 30} textAnchor="middle" fontSize="10" fill={G2}>{`P=${PRICE[j]} 用${R.load[j]}/${RCAP[j]}`}</text>
          </g>
        ))}
      </svg>
      <div className="wrow">
        {A.map((j, i) => (
          <label key={i} className="slider" style={{ gap: 6 }}>
            <span className="slider-label">t{i + 1}（r={TASKS[i].r}）→</span>
            <select value={j} onChange={(e) => setA(A.map((v, k) => (k === i ? +e.target.value : v)))}>
              {SV.map((_, k) => <option key={k} value={k}>v{k + 1}</option>)}
            </select>
          </label>
        ))}
        <button className="wbtn primary" onClick={best}>穷举最优</button>
      </div>
      <div className="wstat">
        <span className="chip info">资源代价 = {R.res}</span>
        <span className="chip info">流量代价 = {R.flow}</span>
        <span className="chip good">总代价 = {R.total}</span>
        <span className={`chip ${R.srvOk ? 'good' : 'bad'}`}>{R.srvOk ? '服务器容量 OK' : '服务器超载（红色）'}</span>
        <span className={`chip ${R.lnkOk ? 'good' : 'bad'}`}>{R.lnkOk ? `链路容量 OK（每条 F=${FCAP}）` : '链路超载'}</span>
      </div>
      <div className="wstat">
        {R.routes.map((r, k) => <span key={k} className="chip info">f{TEDGES[k][0] + 1}{TEDGES[k][1] + 1}={r.f}：{r.path && r.path.length ? r.path.map((e) => `v${SE[e][0] + 1}→v${SE[e][1] + 1}`).join(', ') : '同一台服务器，不走网络'}</span>)}
      </div>
    </Widget>
  )
}

/* ---------- Q4：对偶下界 ---------- */
export function Ch25DualBound() {
  const [z1, setZ1] = useState(0)
  const [z2, setZ2] = useState(0)
  const [nu, setNu] = useState(-1)
  // 实例：min x1²+x2²  s.t. diag(x1-0.5, x2-3) ⪯ 0,  x1+x2 = 2
  const g = -0.25 * ((z1 + nu) ** 2 + (z2 + nu) ** 2) - 0.5 * z1 - 3 * z2 - 2 * nu
  const pstar = 2.5
  const xmin = [-(z1 + nu) / 2, -(z2 + nu) / 2]
  return (
    <Widget title="Q4：任意 (Z ⪰ 0, ν) 都给出一个下界 g(Z,ν) ≤ p*" hint="小例子：min x₁²+x₂²，s.t. diag(x₁−0.5, x₂−3) ⪯ 0（即 x₁ ≤ 0.5, x₂ ≤ 3），x₁+x₂=2。p* = 2.5（绿点）。Z = diag(z₁,z₂)。先令 z₁=z₂=0 调 ν：最好只能到 2（= bᵀ(AAᵀ)⁻¹b，题目要的“非平凡下界”）；再增大 z₁，下界能一直升到 2.5（强对偶）。橙点是 Lagrangian 的最小点 x(Z,ν)。">
      <Mafs viewBox={{ x: [-1.5, 3], y: [-1, 3] }} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Polygon points={[[0.5, 3], [0.5, -5], [-5, -5], [-5, 3]]} color={Theme.indigo} fillOpacity={0.08} />
        <Plot.OfX y={(x) => 2 - x} color={Theme.blue} />
        <Circle center={[0, 0]} radius={Math.sqrt(Math.max(g, 0))} color={Theme.orange} fillOpacity={0.05} />
        <Circle center={[0, 0]} radius={Math.sqrt(pstar)} color={Theme.green} fillOpacity={0} strokeStyle="dashed" />
        <Point x={0.5} y={1.5} color={Theme.green} />
        <Point x={xmin[0]} y={xmin[1]} color={Theme.orange} />
      </Mafs>
      <div className="wrow">
        <Slider label={<M>{'z_1'}</M>} value={z1} set={setZ1} min={0} max={4} />
        <Slider label={<M>{'z_2'}</M>} value={z2} set={setZ2} min={0} max={2} />
        <Slider label={<M>{'\\nu'}</M>} value={nu} set={setNu} min={-5} max={2} />
      </div>
      <div className="wstat">
        <span className={`chip ${g <= pstar + 1e-9 ? 'good' : 'bad'}`}>g(Z,ν) = {g.toFixed(3)} ≤ p* = 2.5</span>
        <span className="chip info">x(Z,ν) = ({xmin[0].toFixed(2)}, {xmin[1].toFixed(2)})</span>
        <span className="chip info">半径 √g 的橙圈总在绿圈内</span>
        <button className="wbtn" onClick={() => { setZ1(0); setZ2(0); setNu(-2) }}>Z=0 时的最好 ν</button>
        <button className="wbtn primary" onClick={() => { setZ1(2); setZ2(0); setNu(-3) }}>对偶最优</button>
      </div>
    </Widget>
  )
}

/* ---------- Q5：对偶分解跑起来 ---------- */
export function Ch25DualDecomp() {
  const [c, setC] = useState(0.04)
  const [alpha, setAlpha] = useState(0.5)
  const [K, setK] = useState(400)
  // 实例（n=1, m=1）：-x - 2y <= -2，(x-y)^2 <= c
  const A = -1, B = -2, d = -2
  const h = (q) => (1 + q) * Math.log(1 + q)
  const truth = useMemo(() => {
    let best = Infinity, bx = 0, by = 0
    for (let i = 0; i <= 600; i++) for (let j = 0; j <= 600; j++) {
      const x = -0.5 + (2 * i) / 600, y = -0.5 + (2 * j) / 600
      if (A * x + B * y <= d + 1e-9 && (x - y) ** 2 <= c + 1e-9) { const v = h(x * x + y * y); if (v < best) { best = v; bx = x; by = y } }
    }
    return { v: best, x: bx, y: by }
  }, [c])
  const sim = useMemo(() => {
    let lam = 0, nu = 0, mu = 1
    const out = []
    for (let k = 1; k <= 1000; k++) {
      const x = (nu - A * lam) / (2 * mu), y = -(B * lam + nu) / (2 * mu)
      const z = nu === 0 ? 0 : -Math.sqrt(c) * Math.sign(nu)
      const s = Math.max(Math.exp(mu - 1) - 1, 0)
      out.push({ x, y, z, s, lam, nu, mu, f: h(x * x + y * y) })
      const a = alpha / Math.sqrt(k)
      lam = Math.max(0, lam + a * (A * x + B * y - d))
      nu = nu + a * (z - x + y)
      mu = Math.min(20, Math.max(0.5, mu + a * (x * x + y * y - s)))
    }
    return out
  }, [c, alpha])
  const cur = sim[K - 1]
  const sc = Math.sqrt(c)
  return (
    <Widget title="Q5：对偶分解——四个子问题各自求解，主节点更新 (λ, ν, μ)" hint="一维小例子：min (1+x²+y²)log(1+x²+y²)，s.t. (x−y)² ≤ c，−x−2y ≤ −2。灰色区域是可行集，绿点是最优解。拖动 k 看迭代点（橙）如何从不可行逐渐靠近最优；下方曲线是目标值，绿色虚线是 p*。（为了数值稳定，这里把 μ 限制在 [0.5, 20]；因为 μ* = h′(s*) ≥ 1，这不改变最优解。）">
      <Mafs viewBox={{ x: [-0.5, 1.5], y: [-0.25, 1.5] }} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={4} />
        <Plot.Inequality y={{ '>=': (x) => Math.max(x - sc, (2 - x) / 2), '<=': (x) => x + sc }} color={Theme.indigo} fillOpacity={0.12} />
        {sim.slice(0, K).filter((_, i) => i % 5 === 0).map((p, i) => <Point key={i} x={p.x} y={p.y} color={Theme.orange} opacity={0.25} />)}
        <Point x={truth.x} y={truth.y} color={Theme.green} />
        <Point x={cur.x} y={cur.y} color={Theme.orange} />
      </Mafs>
      <Spark data={sim.slice(0, K).map((p) => Math.min(p.f, truth.v * 1.6))} ref0={truth.v} label="h(xᵀx+yᵀy) 随迭代（纵轴截断在 1.6·p*）" />
      <div className="wrow">
        <Slider label="k" value={K} set={setK} min={1} max={1000} step={1} fmt={(v) => v.toFixed(0)} />
        <Slider label="c" value={c} set={setC} min={0.01} max={0.5} step={0.01} />
        <Slider label="α" value={alpha} set={setAlpha} min={0.1} max={0.8} />
      </div>
      <div className="wstat">
        <span className="chip info">λ = {cur.lam.toFixed(3)}</span>
        <span className="chip info">ν = {cur.nu.toFixed(3)}</span>
        <span className="chip info">μ = {cur.mu.toFixed(3)}</span>
        <span className="chip info">(x, y) = ({cur.x.toFixed(3)}, {cur.y.toFixed(3)})</span>
        <span className="chip good">目标 {cur.f.toFixed(4)} vs p* ≈ {truth.v.toFixed(4)}</span>
      </div>
    </Widget>
  )
}
