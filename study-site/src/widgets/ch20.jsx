// 第 16 讲 分解方法 Decomposition Methods —— 交互组件（ch20）
import { useState, useMemo, useRef, useEffect } from 'react'
import { Mafs, Plot, Point, Line, Text, Theme, useMovablePoint } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, Tabs, M } from '../components/index.jsx'

// Mafs 外的 SVG 用中性配色
const C = { ink: '#1d1d1f', gray: '#636366', light: '#aeaeb2', line: '#e5e5ea', orange: '#ff9500', red: '#ff3b30', green: '#34c759', brown: '#a2845e' }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const fmt = (v, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '∞')

function golden(f, lo, hi, it = 90) {
  const r = (Math.sqrt(5) - 1) / 2
  let a = lo, b = hi, c = b - r * (b - a), d = a + r * (b - a), fc = f(c), fd = f(d)
  for (let i = 0; i < it; i++) {
    if (fc < fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = f(c) } else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = f(d) }
  }
  return (a + b) / 2
}

/* ---------- 通用：线性纵轴的小折线图 ---------- */
function LineChart({ series, xMax, yMin, yMax, xLabel, yLabel, height = 200, refY }) {
  const W = 600, H = height, L = 52, R = 12, T = 12, B = 34
  let lo = yMin, hi = yMax
  if (lo === undefined || hi === undefined) {
    const all = series.flatMap((s) => s.pts.map((p) => p[1])).filter(Number.isFinite)
    if (refY !== undefined) all.push(refY)
    lo = lo ?? Math.min(...all); hi = hi ?? Math.max(...all)
    if (!(hi > lo)) { hi = lo + 1 }
    const pad = (hi - lo) * 0.08; lo -= pad; hi += pad
  }
  const sx = (x) => L + (x / Math.max(1, xMax)) * (W - L - R)
  const sy = (y) => T + (1 - (clamp(y, lo, hi) - lo) / (hi - lo)) * (H - T - B)
  const span = hi - lo
  const mag = 10 ** Math.floor(Math.log10(span / 4))
  const stepY = [1, 2, 5, 10].map((m) => m * mag).find((s) => span / s <= 6)
  const yt = []
  for (let v = Math.ceil(lo / stepY) * stepY; v <= hi + 1e-12; v += stepY) yt.push(v)
  const stepX = xMax <= 20 ? 2 : xMax <= 60 ? 10 : xMax <= 150 ? 20 : 50
  const xt = []
  for (let x = 0; x <= xMax; x += stepX) xt.push(x)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10, marginTop: 10 }}>
      {yt.map((v, i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="#f0f0f2" />
          <text x={L - 6} y={sy(v) + 4} fontSize="11" textAnchor="end" fill={C.gray}>{Math.abs(v) < 1e-12 ? '0' : +v.toFixed(4)}</text>
        </g>
      ))}
      {xt.map((x) => <text key={x} x={sx(x)} y={H - B + 15} fontSize="11" textAnchor="middle" fill={C.gray}>{x}</text>)}
      <line x1={L} x2={L} y1={T} y2={H - B} stroke={C.light} />
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={C.light} />
      {refY !== undefined && <line x1={L} x2={W - R} y1={sy(refY)} y2={sy(refY)} stroke={C.gray} strokeDasharray="2 4" />}
      <text x={(L + W) / 2} y={H - 4} fontSize="12" textAnchor="middle" fill={C.gray}>{xLabel}</text>
      <text x={L + 6} y={T + 10} fontSize="12" fill={C.gray}>{yLabel}</text>
      {series.map((s, i) => s.pts.length > 0 && (
        <polyline key={i} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeDasharray={s.dash ? '5 4' : undefined}
          points={s.pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} />
      ))}
      {series.filter((s) => s.label).map((s, i) => (
        <g key={'l' + i}>
          <line x1={W - 200} x2={W - 180} y1={T + 10 + i * 16} y2={T + 10 + i * 16} stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash ? '5 4' : undefined} />
          <text x={W - 175} y={T + 14 + i * 16} fontSize="11" fill={C.ink}>{s.label}</text>
        </g>
      ))}
    </svg>
  )
}

function LogChart({ series, xMax, yMin, yMax, xLabel, yLabel, height = 210 }) {
  const W = 600, H = height, L = 52, R = 12, T = 12, B = 34
  const ly0 = Math.log10(yMin), ly1 = Math.log10(yMax)
  const sx = (x) => L + (x / xMax) * (W - L - R)
  const sy = (y) => {
    const v = Math.log10(clamp(y, yMin, yMax))
    return T + (1 - (v - ly0) / (ly1 - ly0)) * (H - T - B)
  }
  const ticks = []
  for (let e = Math.ceil(ly0); e <= Math.floor(ly1); e++) ticks.push(e)
  const stepX = xMax <= 40 ? 5 : xMax <= 120 ? 20 : 50
  const xt = []
  for (let x = 0; x <= xMax; x += stepX) xt.push(x)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10, marginTop: 10 }}>
      {ticks.map((e) => (
        <g key={e}>
          <line x1={L} x2={W - R} y1={sy(10 ** e)} y2={sy(10 ** e)} stroke="#f0f0f2" />
          <text x={L - 6} y={sy(10 ** e) + 4} fontSize="11" textAnchor="end" fill={C.gray}>1e{e}</text>
        </g>
      ))}
      {xt.map((x) => <text key={x} x={sx(x)} y={H - B + 15} fontSize="11" textAnchor="middle" fill={C.gray}>{x}</text>)}
      <line x1={L} x2={L} y1={T} y2={H - B} stroke={C.light} />
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={C.light} />
      <text x={(L + W) / 2} y={H - 4} fontSize="12" textAnchor="middle" fill={C.gray}>{xLabel}</text>
      <text x={L + 6} y={T + 10} fontSize="12" fill={C.gray}>{yLabel}</text>
      {series.map((s, i) => (
        <polyline key={i} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeDasharray={s.dash ? '5 4' : undefined}
          points={s.pts.map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} />
      ))}
      {series.filter((s) => s.label).map((s, i) => (
        <g key={'l' + i}>
          <line x1={W - 210} x2={W - 190} y1={T + 10 + i * 16} y2={T + 10 + i * 16} stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash ? '5 4' : undefined} />
          <text x={W - 185} y={T + 14 + i * 16} fontSize="11" fill={C.ink}>{s.label}</text>
        </g>
      ))}
    </svg>
  )
}

/* 自动运行的小工具：run 为真时每 ms 毫秒调用一次 tick */
function useTicker(run, tick, ms = 220) {
  const ref = useRef(tick)
  ref.current = tick
  useEffect(() => {
    if (!run) return undefined
    const id = setInterval(() => ref.current(), ms)
    return () => clearInterval(id)
  }, [run, ms])
}

/* ================================================================
   复杂变量例子：f_i(x_i, y) = a_i (x_i − y)² + b_i |x_i − c_i| + e y²
   固定 y 时子问题有闭式解（类似 Huber 函数）
   ================================================================ */
const E = 0.08
const P1 = { a: 1, b: 0.8, c: 1.2 }
const P2 = { a: 0.5, b: 1, c: -1.2 }
const fval = (P, x, y) => P.a * (x - y) ** 2 + P.b * Math.abs(x - P.c) + E * y * y
// 原始子问题：min_x f(x, y)
function primalSub(P, y) {
  const u = y - P.c, th = P.b / (2 * P.a)
  const x = Math.abs(u) <= th ? P.c : y - Math.sign(u) * th
  return { x, val: fval(P, x, y), g: 2 * P.a * (y - x) + 2 * E * y } // g = ∂f/∂y 在 (x*, y) 处
}
const phiSum = (y) => primalSub(P1, y).val + primalSub(P2, y).val
const Y_STAR = golden(phiSum, -10, 10, 200)
const P_STAR = phiSum(Y_STAR)
// 对偶子问题：min_{x,y} f(x,y) + s·ν·y   （s = +1 为子问题 1，s = −1 为子问题 2）
function dualSub(P, s, nu) {
  const y = golden((t) => primalSub(P, t).val + s * nu * t, -40, 40)
  const r = primalSub(P, y)
  return { x: r.x, y, val: r.val + s * nu * y }
}
const gDual = (nu) => dualSub(P1, 1, nu).val + dualSub(P2, -1, nu).val
const NU_STAR = golden((n) => -gDual(n), -5, 5, 200)

/* ================= 1. 原始分解：主问题 φ(y) 与次梯度 ================= */
export function Ch20PrimalMaster() {
  const yp = useMovablePoint([1.6, 0], { constrain: 'horizontal', color: Theme.orange })
  const [alpha, setAlpha] = useState(0.4)
  const [hist, setHist] = useState([])
  const y = clamp(yp.x, -3, 3)
  const s1 = primalSub(P1, y), s2 = primalSub(P2, y)
  const phi = s1.val + s2.val
  const G = s1.g + s2.g
  const doStep = (n = 1) => {
    let cur = y
    const pts = []
    for (let i = 0; i < n; i++) {
      const g = primalSub(P1, cur).g + primalSub(P2, cur).g
      pts.push(cur)
      cur = clamp(cur - alpha * g, -3, 3)
    }
    setHist((h) => [...h, ...pts].slice(-40))
    yp.setPoint([cur, 0])
  }
  return (
    <Widget title="原始分解：拖动复杂变量 y，看主问题 φ(y) = φ₁(y) + φ₂(y)"
      hint="橙色点就是复杂变量 y（沿横轴拖动）。对每个 y，两个子问题各自独立求出 x₁*、x₂*，得到最优值 φ₁(y)（橙）、φ₂(y)（绿），它们的和（黑粗线）就是主问题的目标。红色虚线斜率 g₁+g₂ 由子问题的解算出，它就是主问题的次梯度（这里正好是导数）。试试：把 y 拖到右边，红线向上倾斜（g>0），说明应把 y 往左移；再点“主问题走一步”看 y := y − α(g₁+g₂) 如何逼近最低点。">
      <Mafs viewBox={{ x: [-3, 3], y: [-0.4, 4.2] }} height={340} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfX y={(t) => primalSub(P1, t).val} color={Theme.orange} weight={2} />
        <Plot.OfX y={(t) => primalSub(P2, t).val} color={Theme.green} weight={2} />
        <Plot.OfX y={phiSum} color={Theme.blue} weight={3} />
        <Plot.OfX y={(t) => phi + G * (t - y)} color={Theme.red} style="dashed" weight={2} />
        <Line.Segment point1={[y, 0]} point2={[y, phi]} color={Theme.indigo} style="dashed" weight={1} />
        {hist.map((h, i) => <Point key={i} x={h} y={phiSum(h)} color={Theme.red} opacity={0.35} />)}
        <Point x={Y_STAR} y={P_STAR} color={Theme.green} />
        <Text x={Y_STAR} y={P_STAR} attach="s" size={12} color={Theme.green}>y*</Text>
        <Point x={y} y={phi} color={Theme.red} />
        <Text x={-2.95} y={4.0} attach="e" size={12} color={Theme.orange}>φ₁(y)</Text>
        <Text x={-2.95} y={3.65} attach="e" size={12} color={Theme.green}>φ₂(y)</Text>
        <Text x={-2.95} y={3.3} attach="e" size={12}>φ₁+φ₂</Text>
        {yp.element}
      </Mafs>
      <div className="wrow">
        <Slider label={<M>{'\\alpha'}</M>} value={alpha} set={setAlpha} min={0.05} max={1.2} step={0.05} />
        <button className="wbtn primary" onClick={() => doStep(1)}>主问题走一步</button>
        <button className="wbtn" onClick={() => doStep(10)}>连走 10 步</button>
        <button className="wbtn" onClick={() => { setHist([]); yp.setPoint([1.6, 0]) }}>重置</button>
      </div>
      <div className="wstat">
        <span className="chip info">y = {fmt(y)}</span>
        <span className="chip">子问题 1：x₁* = {fmt(s1.x)}，φ₁ = {fmt(s1.val)}，g₁ = {fmt(s1.g)}</span>
        <span className="chip">子问题 2：x₂* = {fmt(s2.x)}，φ₂ = {fmt(s2.val)}，g₂ = {fmt(s2.g)}</span>
        <span className={'chip ' + (Math.abs(G) < 0.02 ? 'good' : 'bad')}>g₁+g₂ = {fmt(G)} {Math.abs(G) < 0.02 ? '≈ 0：到达主问题最优' : G > 0 ? '> 0：y 应减小' : '< 0：y 应增大'}</span>
        <span className="chip">φ(y) − p* = {fmt(phi - P_STAR, 4)}（p* = {fmt(P_STAR)}）</span>
      </div>
    </Widget>
  )
}

/* ================= 2. 对偶分解：局部副本 y₁, y₂ 与价格 ν ================= */
function dualState(nu) {
  const d1 = dualSub(P1, 1, nu), d2 = dualSub(P2, -1, nu)
  const yb = (d1.y + d2.y) / 2
  return {
    nu, d1, d2, yb, g: d1.val + d2.val,
    worse: fval(P1, d1.x, yb) + fval(P2, d2.x, yb),
    better: phiSum(yb),
  }
}

export function Ch20DualConsensus() {
  const [nu0, setNu0] = useState(-0.4)
  const [alpha, setAlpha] = useState(0.25)
  const [hist, setHist] = useState(() => [dualState(-0.4)])
  const [run, setRun] = useState(false)
  const cur = hist[hist.length - 1]
  const step = () => setHist((h) => {
    if (h.length > 60) return h
    const s = h[h.length - 1]
    return [...h, dualState(s.nu - alpha * (s.d2.y - s.d1.y))]
  })
  useTicker(run, step, 350)
  useEffect(() => { if (hist.length > 60) setRun(false) }, [hist.length])
  const reset = (v) => { setRun(false); setHist([dualState(v)]) }
  const gap = cur.d1.y - cur.d2.y
  // 数轴：y 值 → 像素
  const NW = 600, nx = (v) => 30 + ((clamp(v, -3, 3) + 3) / 6) * (NW - 60)
  return (
    <Widget title="对偶分解：价格 ν 把两个局部副本 y₁、y₂ 拉到一起"
      hint="两个子问题各有一份 y 的副本：子问题 1 最小化 f₁(x₁,y₁)+νy₁，子问题 2 最小化 f₂(x₂,y₂)−νy₂，彼此完全独立。主节点只看差值 y₂−y₁，用 ν := ν − α(y₂−y₁) 调价。观察：中间数轴上两个副本之间的“弹簧”越来越短；下图黑线 g(ν)（下界）上升，橙线（重新求解的“更好上界”）和红虚线（直接代入的“较差上界”）下降，三者夹住 p*。试试把 α 调到 0.5 以上，价格会来回振荡。">
      <Mafs viewBox={{ x: [-1, 2.4], y: [-2.2, 2.2] }} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfX y={gDual} color={Theme.blue} weight={3} />
        <Plot.OfX y={(t) => cur.g + gap * (t - cur.nu)} color={Theme.red} style="dashed" weight={1.5} />
        <Line.Segment point1={[-1, P_STAR]} point2={[2.4, P_STAR]} color={Theme.indigo} style="dashed" weight={1} />
        <Text x={2.35} y={P_STAR} attach="nw" size={12}>p*</Text>
        {hist.slice(-25).map((h, i) => <Point key={i} x={h.nu} y={h.g} color={Theme.red} opacity={0.3} />)}
        <Point x={cur.nu} y={cur.g} color={Theme.red} />
        <Text x={cur.nu} y={cur.g} attach="s" size={12}>{`g(ν) = ${cur.g.toFixed(3)}`}</Text>
        <Text x={-0.95} y={2.0} attach="e" size={12}>对偶函数 g(ν)（凹）</Text>
      </Mafs>
      <svg viewBox={`0 0 ${NW} 78`} style={{ width: '100%', height: 'auto', marginTop: 8 }}>
        <line x1={30} x2={NW - 30} y1={44} y2={44} stroke={C.light} />
        {[-3, -2, -1, 0, 1, 2, 3].map((v) => (
          <g key={v}><line x1={nx(v)} x2={nx(v)} y1={40} y2={48} stroke={C.light} /><text x={nx(v)} y={66} fontSize="11" textAnchor="middle" fill={C.gray}>{v}</text></g>
        ))}
        <line x1={nx(Y_STAR)} x2={nx(Y_STAR)} y1={24} y2={52} stroke={C.green} strokeDasharray="3 3" />
        <text x={nx(Y_STAR)} y={20} fontSize="11" textAnchor="middle" fill={C.green}>y*</text>
        <polyline fill="none" stroke={C.gray} strokeWidth="1.5"
          points={Array.from({ length: 25 }, (_, i) => { const t = i / 24; const xx = nx(cur.d1.y) + t * (nx(cur.d2.y) - nx(cur.d1.y)); return `${xx},${44 + (i % 2 ? -6 : 6) * (i > 0 && i < 24 ? 1 : 0)}` }).join(' ')} />
        <circle cx={nx(cur.d1.y)} cy={44} r={8} fill={C.orange} />
        <text x={nx(cur.d1.y)} y={32} fontSize="12" textAnchor="middle" fill={C.orange}>y₁</text>
        <circle cx={nx(cur.d2.y)} cy={44} r={8} fill={C.green} />
        <text x={nx(cur.d2.y)} y={32} fontSize="12" textAnchor="middle" fill={C.green}>y₂</text>
        <rect x={nx(cur.yb) - 4} y={40} width={8} height={8} fill={C.ink} />
        <text x={nx(cur.yb)} y={14} fontSize="11" textAnchor="middle" fill={C.ink}>ȳ</text>
      </svg>
      <div className="wrow">
        <Slider label="初始 ν" value={nu0} set={(v) => { setNu0(v); reset(v) }} min={-1} max={2.2} step={0.05} />
        <Slider label={<M>{'\\alpha'}</M>} value={alpha} set={setAlpha} min={0.05} max={0.7} step={0.05} />
      </div>
      <div className="wrow">
        <button className="wbtn primary" onClick={step}>更新价格一步</button>
        <button className="wbtn" onClick={() => setRun(!run)}>{run ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => reset(nu0)}>重置</button>
      </div>
      <LineChart xMax={Math.max(15, hist.length - 1)} refY={P_STAR} xLabel="迭代 k" yLabel="界"
        series={[
          { pts: hist.map((h, i) => [i, h.worse]), color: C.red, dash: true, label: '较差上界 f₁(x₁,ȳ)+f₂(x₂,ȳ)' },
          { pts: hist.map((h, i) => [i, h.better]), color: C.orange, label: '更好上界 φ₁(ȳ)+φ₂(ȳ)' },
          { pts: hist.map((h, i) => [i, h.g]), color: C.ink, label: '下界 g(ν)' },
        ]} />
      <div className="wstat">
        <span className="chip info">k = {hist.length - 1}，ν = {fmt(cur.nu)}（ν* ≈ {fmt(NU_STAR)}）</span>
        <span className="chip">y₁ = {fmt(cur.d1.y)}，y₂ = {fmt(cur.d2.y)}</span>
        <span className={'chip ' + (Math.abs(gap) < 0.01 ? 'good' : 'bad')}>一致性残差 y₁ − y₂ = {fmt(gap)}{Math.abs(gap) < 0.01 ? '（≈ 可行）' : '（不可行）'}</span>
        <span className="chip">{fmt(cur.g)} ≤ p* = {fmt(P_STAR)} ≤ {fmt(cur.better)} ≤ {fmt(cur.worse)}</span>
      </div>
    </Widget>
  )
}

/* ================= 3. 收敛对比：原始分解 vs 对偶分解 ================= */
function runBoth(rule, a, K) {
  let y = 2, nu = -0.4
  const pr = [], du = [], ub = []
  for (let k = 1; k <= K; k++) {
    const al = rule === 'const' ? a : a / Math.sqrt(k)
    // 原始分解：每个迭代点都可行，f(y^(k)) − p*
    pr.push([k, Math.max(phiSum(y) - P_STAR, 1e-9)])
    y = y - al * (primalSub(P1, y).g + primalSub(P2, y).g)
    // 对偶分解：下界差距 p* − g(ν) 与可行化上界 φ(ȳ) − p*
    const d1 = dualSub(P1, 1, nu), d2 = dualSub(P2, -1, nu)
    du.push([k, Math.max(P_STAR - (d1.val + d2.val), 1e-9)])
    ub.push([k, Math.max(phiSum((d1.y + d2.y) / 2) - P_STAR, 1e-9)])
    nu = nu - al * (d2.y - d1.y)
  }
  return { pr, du, ub }
}

export function Ch20Compare() {
  const [rule, setRule] = useState('const')
  const [a, setA] = useState(0.25)
  const [K, setK] = useState(40)
  const res = useMemo(() => runBoth(rule, a, K), [rule, a, K])
  const last = (s) => s[s.length - 1][1]
  return (
    <Widget title="同一个问题，两种分解：收敛对比"
      hint="同一个例子（与上面两个交互相同）。黑线：原始分解的 f(y⁽ᵏ⁾) − p*（每步都可行，所以是真实的次优差）；红线：对偶分解的 p* − g(ν⁽ᵏ⁾)（下界离最优还差多少）；橙线：对偶分解用 ȳ 重新求解得到的可行上界与 p* 的差。试试：把常数步长 α 从 0.25 调到 0.6，看对偶分解开始振荡；切换到递减步长 α/√k，看振荡如何被压下去但速度变慢。">
      <Tabs tabs={[{ value: 'const', label: '常数步长 α' }, { value: 'dim', label: '递减步长 α/√k' }]} value={rule} set={setRule} />
      <div className="wrow">
        <Slider label={<M>{'\\alpha'}</M>} value={a} set={setA} min={0.05} max={1} step={0.05} />
        <Slider label="迭代次数 K" value={K} set={setK} min={10} max={120} step={10} fmt={(v) => v.toFixed(0)} />
      </div>
      <LogChart xMax={K} yMin={1e-8} yMax={10} xLabel="迭代 k" yLabel="与 p* 的差距"
        series={[
          { pts: res.pr, color: C.ink, width: 2.2, label: '原始分解 f(y⁽ᵏ⁾) − p*' },
          { pts: res.du, color: C.red, width: 2, label: '对偶分解 p* − g(ν⁽ᵏ⁾)' },
          { pts: res.ub, color: C.orange, width: 1.6, dash: true, label: '对偶分解 φ(ȳ) − p*' },
        ]} />
      <div className="wstat">
        <span className="chip">原始分解最后：{last(res.pr).toExponential(2)}</span>
        <span className="chip">对偶下界差距：{last(res.du).toExponential(2)}</span>
        <span className="chip">对偶可行上界差距：{last(res.ub).toExponential(2)}</span>
        <span className="chip info">原始分解：迭代点始终可行；对偶分解：只在极限处 y₁ = y₂</span>
      </div>
    </Widget>
  )
}

/* ================================================================
   复杂约束例子：两个用户分享 CAP 单位资源
   f_i(x_i) = −w_i log(1 + x_i)，x_i ≥ 0；h_i(x_i) = x_i − CAP/2
   耦合约束 h₁ + h₂ ≤ 0 ⇔ x₁ + x₂ ≤ CAP
   ================================================================ */
const W1 = 1.2, W2 = 0.6, CAP = 3
const fU = (w, x) => -w * Math.log(1 + x)
const LAM_STAR = (W1 + W2) / (CAP + 2)
const X1_STAR = W1 / LAM_STAR - 1, X2_STAR = W2 / LAM_STAR - 1
const P2_STAR = fU(W1, X1_STAR) + fU(W2, X2_STAR)
const T_STAR = X1_STAR - CAP / 2

/* ================= 4. 原始分解：资源分配 t ================= */
export function Ch20Allocation() {
  const tp = useMovablePoint([-1, 0], { constrain: 'horizontal', color: Theme.orange })
  const [alpha, setAlpha] = useState(1.5)
  const [hist, setHist] = useState([])
  const lim = CAP / 2 - 0.001
  const t = clamp(tp.x, -lim, lim)
  const r1 = CAP / 2 + t, r2 = CAP / 2 - t // 两个子问题分到的资源
  const phi1 = (s) => fU(W1, CAP / 2 + s), phi2 = (s) => fU(W2, CAP / 2 - s)
  const l1 = W1 / (1 + r1), l2 = W2 / (1 + r2) // 资源约束的最优乘子（约束总是紧的）
  const sub = l2 - l1
  const doStep = (n) => {
    let cur = t
    const pts = []
    for (let i = 0; i < n; i++) {
      pts.push(cur)
      const a1 = W1 / (1 + CAP / 2 + cur), a2 = W2 / (1 + CAP / 2 - cur)
      cur = clamp(cur - alpha * (a2 - a1), -lim, lim)
    }
    setHist((h) => [...h, ...pts].slice(-40))
    tp.setPoint([cur, 0])
  }
  const bar = (v, col) => <span style={{ display: 'inline-block', width: Math.min(160, v * 200), height: 8, borderRadius: 4, background: col, marginLeft: 6, verticalAlign: 'middle' }} />
  return (
    <Widget title="原始分解（复杂约束）：主节点分配资源 t"
      hint="两个用户共享 3 单位资源。主节点给用户 1 分 1.5+t、给用户 2 分 1.5−t（拖动橙点改变 t）。每个子问题在自己的份额内最优地使用资源，并报告乘子 λᵢ（= 再多给一单位资源，目标能降多少，即“边际价值”）。主问题次梯度是 λ₂ − λ₁：谁的 λ 大，就把资源往谁那边挪。注意：无论 t 取多少，x₁+x₂ ≤ 3 始终成立——原始分解的每个迭代点都可行。">
      <Mafs viewBox={{ x: [-1.7, 1.7], y: [-2.1, 0.4] }} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfX y={phi1} domain={[-lim, lim]} color={Theme.orange} weight={2} />
        <Plot.OfX y={phi2} domain={[-lim, lim]} color={Theme.green} weight={2} />
        <Plot.OfX y={(s) => phi1(s) + phi2(s)} domain={[-lim, lim]} color={Theme.blue} weight={3} />
        <Plot.OfX y={(s) => phi1(t) + phi2(t) + sub * (s - t)} color={Theme.red} style="dashed" weight={1.5} />
        {hist.map((h, i) => <Point key={i} x={h} y={phi1(h) + phi2(h)} color={Theme.red} opacity={0.35} />)}
        <Point x={T_STAR} y={P2_STAR} color={Theme.green} />
        <Text x={T_STAR} y={P2_STAR} attach="s" size={12} color={Theme.green}>t*</Text>
        <Point x={t} y={phi1(t) + phi2(t)} color={Theme.red} />
        <Text x={-1.65} y={0.25} attach="e" size={12} color={Theme.orange}>φ₁(t)</Text>
        <Text x={1.65} y={0.25} attach="w" size={12} color={Theme.green}>φ₂(t)</Text>
        {tp.element}
      </Mafs>
      <div className="wrow">
        <Slider label={<M>{'\\alpha'}</M>} value={alpha} set={setAlpha} min={0.2} max={4} step={0.1} />
        <button className="wbtn primary" onClick={() => doStep(1)}>更新分配一步</button>
        <button className="wbtn" onClick={() => doStep(10)}>连走 10 步</button>
        <button className="wbtn" onClick={() => { setHist([]); tp.setPoint([-1, 0]) }}>重置</button>
      </div>
      <div style={{ fontSize: 13, color: C.ink, marginTop: 10, lineHeight: 1.9 }}>
        <div>用户 1：资源上限 {fmt(r1, 2)}，用量 x₁ = {fmt(r1, 2)}，λ₁ = {fmt(l1)} {bar(l1, C.orange)}</div>
        <div>用户 2：资源上限 {fmt(r2, 2)}，用量 x₂ = {fmt(r2, 2)}，λ₂ = {fmt(l2)} {bar(l2, C.green)}</div>
      </div>
      <div className="wstat">
        <span className="chip info">t = {fmt(t)}（t* = {fmt(T_STAR)}）</span>
        <span className={'chip ' + (Math.abs(sub) < 0.005 ? 'good' : 'bad')}>次梯度 λ₂ − λ₁ = {fmt(sub)} {Math.abs(sub) < 0.005 ? '≈ 0：边际价值相等，最优' : sub < 0 ? '< 0：t 增大（多给用户 1）' : '> 0：t 减小（多给用户 2）'}</span>
        <span className="chip good">x₁ + x₂ = {fmt(r1 + r2, 2)} ≤ 3：始终可行</span>
        <span className="chip">φ₁+φ₂ − p* = {fmt(phi1(t) + phi2(t) - P2_STAR, 4)}</span>
      </div>
    </Widget>
  )
}

/* ================= 5. 对偶分解：市场定价 λ ================= */
const demand = (w, lam) => Math.max(0, w / Math.max(lam, 1e-6) - 1)
function marketState(lam) {
  const x1 = demand(W1, lam), x2 = demand(W2, lam)
  const g = fU(W1, x1) + lam * (x1 - CAP / 2) + fU(W2, x2) + lam * (x2 - CAP / 2)
  const tot = x1 + x2
  const sc = tot > CAP ? CAP / tot : 1 // 可行化：等比例缩放
  return { lam, x1, x2, res: tot - CAP, g, feas: fU(W1, sc * x1) + fU(W2, sc * x2) }
}

export function Ch20Market() {
  const [lam0, setLam0] = useState(0.15)
  const [alpha, setAlpha] = useState(0.05)
  const [hist, setHist] = useState(() => [marketState(0.15)])
  const [run, setRun] = useState(false)
  const cur = hist[hist.length - 1]
  const step = () => setHist((h) => {
    if (h.length > 80) return h
    const s = h[h.length - 1]
    return [...h, marketState(Math.max(0, s.lam + alpha * s.res))]
  })
  useTicker(run, step, 300)
  useEffect(() => { if (hist.length > 80) setRun(false) }, [hist.length])
  const reset = (v) => { setRun(false); setHist([marketState(v)]) }
  const balanced = Math.abs(cur.res) < 0.02
  return (
    <Widget title="对偶分解（复杂约束）：市场定价，直到供需平衡"
      hint="横轴是资源用量，纵轴是价格 λ。两条需求曲线：给定价格 λ，用户 i 独立解 min −wᵢlog(1+xᵢ) + λxᵢ，得到需求 xᵢ(λ)（橙、绿），总需求是黑线；竖直灰线是供给 3。主节点只看“超额需求” x₁+x₂−3：需求过多就涨价，过少就降价，λ := (λ + α(x₁+x₂−3))₊。点“自动运行”，看红色价格线如何移动到总需求与供给的交点。试试初始价格设得很高（需求为 0），或者把 α 调大到 0.3 看价格振荡。">
      <Mafs viewBox={{ x: [-0.2, 5.2], y: [-0.1, 1.3] }} height={280} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfY x={(l) => demand(W1, l)} domain={[0.1, 1.3]} color={Theme.orange} weight={2} />
        <Plot.OfY x={(l) => demand(W2, l)} domain={[0.1, 1.3]} color={Theme.green} weight={2} />
        <Plot.OfY x={(l) => demand(W1, l) + demand(W2, l)} domain={[0.25, 1.3]} color={Theme.blue} weight={3} />
        <Line.Segment point1={[CAP, -0.1]} point2={[CAP, 1.3]} color={Theme.indigo} weight={2} />
        <Text x={CAP} y={1.25} attach="e" size={12}>供给 = 3</Text>
        <Line.Segment point1={[-0.2, cur.lam]} point2={[5.2, cur.lam]} color={Theme.red} style="dashed" weight={1.5} />
        <Point x={cur.x1} y={cur.lam} color={Theme.orange} />
        <Point x={cur.x2} y={cur.lam} color={Theme.green} />
        {cur.x1 + cur.x2 <= 5.2 && <Point x={cur.x1 + cur.x2} y={cur.lam} color={Theme.red} />}
        <Point x={CAP} y={LAM_STAR} color={Theme.green} />
        <Text x={CAP} y={LAM_STAR} attach="se" size={12} color={Theme.green}>均衡 λ*</Text>
        <Text x={4.0} y={0.12} attach="n" size={12}>总需求</Text>
      </Mafs>
      <div className="wrow">
        <Slider label="初始 λ" value={lam0} set={(v) => { setLam0(v); reset(v) }} min={0.05} max={1.2} step={0.01} />
        <Slider label={<M>{'\\alpha'}</M>} value={alpha} set={setAlpha} min={0.01} max={0.4} step={0.01} />
      </div>
      <div className="wrow">
        <button className="wbtn primary" onClick={step}>调价一步</button>
        <button className="wbtn" onClick={() => setRun(!run)}>{run ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => reset(lam0)}>重置</button>
      </div>
      <LineChart xMax={Math.max(20, hist.length - 1)} refY={P2_STAR} xLabel="迭代 k" yLabel="目标值（最小化）" height={180}
        series={[
          { pts: hist.map((h, i) => [i, h.feas]), color: C.orange, label: '可行化后的目标（上界）' },
          { pts: hist.map((h, i) => [i, h.g]), color: C.ink, label: '对偶函数 g(λ)（下界）' },
        ]} />
      <div className="wstat">
        <span className="chip info">k = {hist.length - 1}，λ = {fmt(cur.lam)}（λ* = {fmt(LAM_STAR)}）</span>
        <span className="chip">x₁ = {fmt(cur.x1)}，x₂ = {fmt(cur.x2)}</span>
        <span className={'chip ' + (balanced ? 'good' : 'bad')}>耦合约束残差 x₁+x₂−3 = {fmt(cur.res)} {balanced ? '（供需平衡）' : cur.res > 0 ? '（超额需求 → 涨价）' : '（资源闲置 → 降价）'}</span>
        <span className="chip">g(λ) = {fmt(cur.g)} ≤ p* = {fmt(P2_STAR)}</span>
      </div>
    </Widget>
  )
}

/* ================= 6. 网络速率控制 ================= */
// 3 条链路串联 A—B—C—D；4 条流
const ROUTES = [[0, 1, 2], [0], [1], [1, 2]]
const FLOW_COL = [C.ink, C.orange, C.green, C.brown]
const FLOW_NAME = ['流 1：A→D', '流 2：A→B', '流 3：B→C', '流 4：B→D']
function rateState(lam, cap) {
  const Lam = ROUTES.map((r) => r.reduce((s, i) => s + lam[i], 0))
  const f = Lam.map((v) => 1 / Math.max(v, 1e-3))
  const t = cap.map((_, i) => ROUTES.reduce((s, r, j) => s + (r.includes(i) ? f[j] : 0), 0))
  const eta = t.map((v, i) => v / cap[i])
  const ff = f.map((v, j) => v / Math.max(...ROUTES[j].map((i) => eta[i])))
  const U = ff.reduce((s, v) => s + Math.log(v), 0)
  const negg = lam.reduce((s, v, i) => s + v * cap[i], 0) - Lam.reduce((s, v) => s + Math.log(Math.max(v, 1e-3)) + 1, 0)
  return { lam, Lam, f, t, eta, ff, U, negg }
}

export function Ch20RateControl() {
  const [cap, setCap] = useState([1, 1.5, 1])
  const [alpha, setAlpha] = useState(0.5)
  const [hist, setHist] = useState(() => [rateState([1, 1, 1], [1, 1.5, 1])])
  const [run, setRun] = useState(false)
  const cur = hist[hist.length - 1]
  const step = () => setHist((h) => {
    if (h.length > 100) return h
    const s = h[h.length - 1]
    const lam = s.lam.map((v, i) => Math.max(0, v - alpha * (cap[i] - s.t[i])))
    return [...h, rateState(lam, cap)]
  })
  useTicker(run, step, 250)
  useEffect(() => { if (hist.length > 100) setRun(false) }, [hist.length])
  const reset = (c = cap) => { setRun(false); setHist([rateState([1, 1, 1], c)]) }
  const setC = (i, v) => { const c = cap.map((x, j) => (j === i ? v : x)); setCap(c); reset(c) }
  // 网络图
  const NW = 600, nodeX = [60, 220, 380, 540], linkY = 150
  const laneY = [40, 68, 96, 124]
  return (
    <Widget title="网络速率控制：链路定价，流自己调速"
      hint="三条链路串联（A—B—C—D），四条流走固定路径。每一步：① 每条流把路径上的链路价格加起来得到 Λⱼ；② 各流独立选速率 fⱼ = 1/Λⱼ（对数效用）；③ 每条链路算余量 sᵢ = cᵢ − (Rf)ᵢ；④ 链路调价 λ := (λ − αs)₊。观察：超载（红色）链路涨价，闲置链路价格降到 0（互补松弛）。下图红线 U(f^feas)（可行速率的效用）上升、黑虚线 −g(λ)（对偶上界）下降，两者夹住最优效用。试试把链路 3 的容量调小，看哪个价格变成正的。">
      <svg viewBox={`0 0 ${NW} 230`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10 }}>
        {ROUTES.map((r, j) => {
          const x0 = nodeX[Math.min(...r)], x1 = nodeX[Math.max(...r) + 1]
          return (
            <g key={j}>
              <line x1={x0} x2={x1} y1={laneY[j]} y2={laneY[j]} stroke={FLOW_COL[j]} strokeWidth={2 + 6 * Math.min(1.2, cur.f[j])} strokeLinecap="round" opacity={0.85} />
              <text x={x0 + 4} y={laneY[j] - 8} fontSize="11" fill={FLOW_COL[j]}>{FLOW_NAME[j]}　Λ={cur.Lam[j].toFixed(2)}　f={cur.f[j].toFixed(3)}</text>
            </g>
          )
        })}
        {[0, 1, 2].map((i) => {
          const over = cur.eta[i] > 1.0001
          const xa = nodeX[i], xb = nodeX[i + 1], w = xb - xa - 30
          return (
            <g key={i}>
              <line x1={xa} x2={xb} y1={linkY} y2={linkY} stroke={C.light} strokeWidth="10" strokeLinecap="round" />
              <rect x={xa + 15} y={linkY + 18} width={w} height={8} rx={4} fill={C.line} />
              <rect x={xa + 15} y={linkY + 18} width={w * Math.min(1, cur.eta[i] / 1.5)} height={8} rx={4} fill={over ? C.red : C.green} />
              <line x1={xa + 15 + w / 1.5} x2={xa + 15 + w / 1.5} y1={linkY + 14} y2={linkY + 30} stroke={C.ink} />
              <text x={(xa + xb) / 2} y={linkY + 44} fontSize="11" textAnchor="middle" fill={over ? C.red : C.ink}>链路 {i + 1}：η = {cur.eta[i].toFixed(2)}，c = {cap[i].toFixed(2)}</text>
              <text x={(xa + xb) / 2} y={linkY + 62} fontSize="12" textAnchor="middle" fill={C.ink} fontWeight="600">价格 λ{i + 1} = {cur.lam[i].toFixed(3)}</text>
            </g>
          )
        })}
        {['A', 'B', 'C', 'D'].map((n, i) => (
          <g key={n}><circle cx={nodeX[i]} cy={linkY} r={11} fill="#fff" stroke={C.ink} strokeWidth="1.5" /><text x={nodeX[i]} y={linkY + 4} fontSize="11" textAnchor="middle" fill={C.ink}>{n}</text></g>
        ))}
      </svg>
      <div className="wrow">
        {[0, 1, 2].map((i) => <Slider key={i} label={`c${i + 1}`} value={cap[i]} set={(v) => setC(i, v)} min={0.3} max={2} step={0.05} />)}
        <Slider label={<M>{'\\alpha'}</M>} value={alpha} set={setAlpha} min={0.1} max={1.5} step={0.05} />
      </div>
      <div className="wrow">
        <button className="wbtn primary" onClick={step}>迭代一步</button>
        <button className="wbtn" onClick={() => setRun(!run)}>{run ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => reset()}>重置（λ = 1）</button>
      </div>
      <LineChart xMax={Math.max(20, hist.length - 1)} xLabel="迭代 k" yLabel="效用" height={190}
        series={[
          { pts: hist.map((h, i) => [i, h.U]), color: C.red, label: 'U(f^feas)（可行，下界）' },
          { pts: hist.map((h, i) => [i, h.negg]), color: C.ink, dash: true, label: '−g(λ)（对偶，上界）' },
        ]} />
      <div className="wstat">
        <span className="chip info">k = {hist.length - 1}</span>
        <span className="chip">U(f^feas) = {fmt(cur.U, 4)}</span>
        <span className="chip">−g(λ) = {fmt(cur.negg, 4)}</span>
        <span className={'chip ' + (cur.negg - cur.U < 1e-3 ? 'good' : '')}>对偶间隙 = {fmt(cur.negg - cur.U, 4)}</span>
        <span className={'chip ' + (Math.max(...cur.eta) > 1.0001 ? 'bad' : 'good')}>原迭代点 f {Math.max(...cur.eta) > 1.0001 ? '超载（不可行），需缩放成 f^feas' : '满足 Rf ≤ c'}</span>
      </div>
    </Widget>
  )
}
