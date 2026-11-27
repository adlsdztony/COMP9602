// 第 18 讲 非凸优化方法 Nonconvex methods —— 交互组件
import { useState, useMemo, useEffect } from 'react'
import { Mafs, Plot, Point, Line, Text, Theme, useMovablePoint } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, Tabs, M } from '../components/index.jsx'

const C = { ink: '#1d1d1f', gray: '#636366', light: '#aeaeb2', line: '#e5e5ea', orange: '#ff9500', red: '#ff3b30', green: '#34c759', brown: '#a2845e' }

/* ---------- 共用的多谷函数 f(x)，定义在 [-4, 4] 上 ---------- */
const A = -4, B = 4
const f = (x) => 0.12 * x * x + Math.sin(1.8 * x) + 0.5 * Math.sin(4 * x + 1)
const df = (x) => 0.24 * x + 1.8 * Math.cos(1.8 * x) + 2 * Math.cos(4 * x + 1)
const d2f = (x) => 0.24 - 3.24 * Math.sin(1.8 * x) - 8 * Math.sin(4 * x + 1)
// 全局最优（网格搜索得到，仅用于对照）
const GLOBAL = (() => { let bx = A, bv = Infinity; for (let x = A; x <= B; x += 0.0005) { const v = f(x); if (v < bv) { bv = v; bx = x } } return { x: bx, v: bv } })()
// Lipschitz 常数：|f'| 的最大值（留一点余量）
const LIP = (() => { let m = 0; for (let x = A; x <= B; x += 0.001) m = Math.max(m, Math.abs(df(x))); return m * 1.02 })()
const VIEW = { x: [-4.4, 4.4], y: [-2.6, 2.9] }
const clampY = (y) => Math.max(VIEW.y[0], Math.min(VIEW.y[1], y))
const clampX = (x) => Math.max(A, Math.min(B, x))
function rng(seed) { let s = (seed * 9301 + 49297) % 233280; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 } }

/* =====================================================================
   1. Branch and bound（一维区间版）
   ===================================================================== */
function boundsOf(a, b) {
  const m = (a + b) / 2
  const fa = f(a), fb = f(b), fm = f(m)
  // 上界：区间内某个点的函数值（取三个点里最好的）
  const cand = [[a, fa], [m, fm], [b, fb]].sort((p, q) => p[1] - q[1])[0]
  // 下界：Lipschitz 下界  min f ≥ (f(a)+f(b))/2 − L(b−a)/2
  const lb = (fa + fb) / 2 - (LIP * (b - a)) / 2
  return { lb: Math.min(lb, cand[1]), ub: cand[1], ubx: cand[0] }
}
function runBB(maxIter) {
  const nodes = []
  const add = (a, b, depth, parent) => { const n = { id: nodes.length, a, b, depth, parent, status: 'active', ...boundsOf(a, b) }; nodes.push(n); return n }
  add(A, B, 0, -1)
  let U = nodes[0].ub, Ux = nodes[0].ubx
  const hist = []
  const snap = () => {
    const act = nodes.filter((n) => n.status === 'active')
    const L = Math.min(...act.map((n) => n.lb))
    hist.push({ nodes: nodes.map((n) => ({ ...n })), L, U, Ux, nAct: act.length })
  }
  snap()
  for (let it = 0; it < maxIter; it++) {
    const act = nodes.filter((n) => n.status === 'active')
    if (!act.length) break
    const q = act.reduce((p, n) => (n.lb < p.lb ? n : p))
    q.status = 'branched'
    const m = (q.a + q.b) / 2
    const c1 = add(q.a, m, q.depth + 1, q.id), c2 = add(m, q.b, q.depth + 1, q.id)
    for (const c of [c1, c2]) if (c.ub < U) { U = c.ub; Ux = c.ubx }
    for (const n of nodes) if (n.status === 'active' && n.lb > U) n.status = 'pruned'
    snap()
  }
  return hist
}
const BB_HIST = runBB(60)

function GapChart({ hist, k, eps }) {
  const W = 600, H = 170, L = 46, R = 12, T = 12, Bm = 28
  const n = hist.length - 1
  const lo = -6, hi = 2
  const sx = (i) => L + (i / n) * (W - L - R)
  const sy = (v) => T + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - T - Bm)
  const pts = (key) => hist.slice(0, k + 1).map((h, i) => `${sx(i)},${sy(h[key])}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10, marginTop: 10 }}>
      {[-6, -4, -2, 0, 2].map((v) => (
        <g key={v}><line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="#f0f0f2" /><text x={L - 6} y={sy(v) + 4} fontSize="11" textAnchor="end" fill={C.gray}>{v}</text></g>
      ))}
      <line x1={L} x2={W - R} y1={sy(GLOBAL.v)} y2={sy(GLOBAL.v)} stroke={C.light} strokeDasharray="4 4" />
      <text x={W - R} y={sy(GLOBAL.v) - 4} fontSize="11" textAnchor="end" fill={C.gray}>f* ≈ {GLOBAL.v.toFixed(3)}</text>
      <polyline fill="none" stroke={C.red} strokeWidth="2" points={pts('U')} />
      <polyline fill="none" stroke={C.green} strokeWidth="2" points={pts('L')} />
      <text x={(L + W) / 2} y={H - 6} fontSize="12" textAnchor="middle" fill={C.gray}>迭代次数（0 – {n}）</text>
      <text x={L + 6} y={T + 12} fontSize="11" fill={C.red}>U（上界）</text>
      <text x={L + 76} y={T + 12} fontSize="11" fill={C.green}>L（下界）</text>
      <text x={L + 146} y={T + 12} fontSize="11" fill={C.gray}>ε = {eps.toFixed(2)}</text>
    </svg>
  )
}

function BBTree({ nodes }) {
  const W = 600, Lm = 16, R = 16, rowH = 26, T = 14
  const maxD = Math.max(...nodes.map((n) => n.depth))
  const H = T * 2 + maxD * rowH
  const sx = (x) => Lm + ((x - A) / (B - A)) * (W - Lm - R)
  const pos = (n) => [sx((n.a + n.b) / 2), T + n.depth * rowH]
  const col = (n) => (n.status === 'pruned' ? C.light : n.status === 'active' ? C.orange : C.ink)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10, marginTop: 10 }}>
      {nodes.filter((n) => n.parent >= 0).map((n) => {
        const [x1, y1] = pos(nodes[n.parent]), [x2, y2] = pos(n)
        return <line key={'e' + n.id} x1={x1} y1={y1} x2={x2} y2={y2} stroke={n.status === 'pruned' ? C.line : C.light} />
      })}
      {nodes.map((n) => {
        const [x, y] = pos(n)
        return <circle key={n.id} cx={x} cy={y} r={n.depth < 3 ? 5 : 3.5} fill={n.status === 'branched' ? '#fff' : col(n)} stroke={col(n)} strokeWidth="1.5" />
      })}
    </svg>
  )
}

export function Ch22BranchBound() {
  const [k, setK] = useState(0)
  const [eps, setEps] = useState(0.05)
  const [run, setRun] = useState(false)
  const stopAt = useMemo(() => { const i = BB_HIST.findIndex((h) => h.U - h.L <= eps); return i < 0 ? BB_HIST.length - 1 : i }, [eps])
  useEffect(() => {
    if (!run) return
    if (k >= stopAt) { setRun(false); return }
    const t = setTimeout(() => setK((v) => v + 1), 450)
    return () => clearTimeout(t)
  }, [run, k, stopAt])
  const h = BB_HIST[Math.min(k, stopAt)]
  const done = h.U - h.L <= eps
  const nPruned = h.nodes.filter((n) => n.status === 'pruned').length
  return (
    <Widget title="Branch and bound：区间不断二分，上下界夹逼 f*" hint="点“下一步”：每次挑下界最小的活跃区间一分为二。看两件事：上方每个区间的下界横线（绿）在抬高，红色 U 在下降；下界高于 U 的区间被剪枝（变灰），树上就不再往下长。试试把 ε 调小，需要更多步。">
      <Mafs viewBox={VIEW} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={false} />
        <Plot.OfX y={f} domain={[A, B]} color={Theme.blue} />
        {h.nodes.filter((n) => n.status !== 'branched').map((n) => (
          <Line.Segment key={n.id} point1={[n.a, clampY(n.lb)]} point2={[n.b, clampY(n.lb)]}
            color={n.status === 'pruned' ? Theme.indigo : Theme.green} opacity={n.status === 'pruned' ? 0.35 : 0.9} weight={2} />
        ))}
        {h.nodes.filter((n) => n.status !== 'branched').map((n) => (
          <Line.Segment key={'s' + n.id} point1={[n.a, -2.45]} point2={[n.b, -2.45]}
            color={n.status === 'pruned' ? Theme.indigo : Theme.orange} opacity={n.status === 'pruned' ? 0.3 : 1} weight={5} />
        ))}
        <Line.Segment point1={[A, h.U]} point2={[B, h.U]} color={Theme.red} style="dashed" />
        <Point x={h.Ux} y={h.U} color={Theme.red} />
        <Text x={B} y={h.U} attach="ne" size={13} color={Theme.red}>U</Text>
      </Mafs>
      <div className="wrow">
        <button className="wbtn primary" onClick={() => setK(Math.min(k + 1, stopAt))} disabled={k >= stopAt}>下一步 →</button>
        <button className="wbtn" onClick={() => setRun(!run)} disabled={k >= stopAt}>{run ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => { setRun(false); setK(0) }}>重置</button>
        <Slider label={<M>{'\\epsilon'}</M>} value={eps} set={(v) => { setEps(v); setK(0); setRun(false) }} min={0.01} max={0.5} step={0.01} />
      </div>
      <div className="wstat">
        <span className="chip info">迭代 {Math.min(k, stopAt)}</span>
        <span className="chip info">U = {h.U.toFixed(3)}</span>
        <span className="chip info">L = {h.L.toFixed(3)}</span>
        <span className={`chip ${done ? 'good' : 'bad'}`}>U − L = {(h.U - h.L).toFixed(3)} {done ? '≤ ε，停止' : '> ε'}</span>
        <span className="chip info">活跃 {h.nAct} · 剪枝 {nPruned}</span>
      </div>
      <BBTree nodes={h.nodes} />
      <div style={{ fontSize: 12, color: C.gray, marginTop: 4 }}>树：每层是一次二分，横坐标是区间中点。橙色实心 = 活跃（还要搜），黑色空心 = 已分支，灰色 = 剪枝。</div>
      <GapChart hist={BB_HIST.slice(0, stopAt + 1)} k={Math.min(k, stopAt)} eps={eps} />
    </Widget>
  )
}

/* =====================================================================
   2. 局部搜索：单起点 / 多起点 / 模拟退火
   ===================================================================== */
function descend(x0, step = 0.04, iters = 300) {
  const path = [x0]
  let x = x0
  for (let i = 0; i < iters; i++) {
    const nx = clampX(x - step * df(x))
    path.push(nx)
    if (Math.abs(nx - x) < 1e-5) break
    x = nx
  }
  return path
}
function anneal(x0, T0, seed, iters = 600) {
  const r = rng(seed)
  let x = x0, fx = f(x), best = x, fb = fx
  const path = [x]
  for (let i = 0; i < iters; i++) {
    const T = T0 * (1 - i / iters) + 1e-4
    const y = clampX(x + (r() - 0.5) * 1.0) // 邻域：当前点左右 0.5 以内
    const fy = f(y)
    if (fy <= fx || r() < Math.exp(-(fy - fx) / T)) { x = y; fx = fy }
    if (fx < fb) { best = x; fb = fx }
    path.push(x)
  }
  return { path, best, fb }
}
const isGlobal = (x) => Math.abs(x - GLOBAL.x) < 0.15

export function Ch22LocalSearch() {
  const [mode, setMode] = useState('single')
  const [K, setK] = useState(5)
  const [T0, setT0] = useState(0.8)
  const [seed, setSeed] = useState(1)
  const p = useMovablePoint([2.0, f(2.0)], { color: Theme.orange, constrain: ([x]) => [clampX(x), f(clampX(x))] })
  const x0 = p.x

  const single = useMemo(() => descend(x0), [x0])
  const multi = useMemo(() => {
    const r = rng(seed * 7 + 3)
    return Array.from({ length: K }, () => { const s = A + r() * (B - A); const path = descend(s); return { s, end: path[path.length - 1] } })
  }, [K, seed])
  const sa = useMemo(() => anneal(x0, T0, seed), [x0, T0, seed])

  let stats = null, layer = null
  if (mode === 'single') {
    const e = single[single.length - 1]
    layer = <>
      {single.slice(0, 60).map((x, i) => <Point key={i} x={x} y={f(x)} color={Theme.indigo} opacity={0.5} />)}
      <Point x={e} y={f(e)} color={isGlobal(e) ? Theme.green : Theme.red} />
    </>
    stats = <>
      <span className="chip info">迭代 {single.length - 1} 步</span>
      <span className="chip info">终点 x = {e.toFixed(3)}，f = {f(e).toFixed(3)}</span>
      <span className={`chip ${isGlobal(e) ? 'good' : 'bad'}`}>{isGlobal(e) ? '到达全局最优' : '困在局部最优'}</span>
    </>
  } else if (mode === 'multi') {
    const best = multi.reduce((a, b) => (f(b.end) < f(a.end) ? b : a))
    const hit = multi.filter((m) => isGlobal(m.end)).length
    layer = <>
      {multi.map((m, i) => <Line.Segment key={'l' + i} point1={[m.s, f(m.s)]} point2={[m.end, f(m.end)]} color={Theme.indigo} opacity={0.4} />)}
      {multi.map((m, i) => <Point key={'s' + i} x={m.s} y={f(m.s)} color={Theme.indigo} />)}
      {multi.map((m, i) => <Point key={'e' + i} x={m.end} y={f(m.end)} color={isGlobal(m.end) ? Theme.green : Theme.red} />)}
    </>
    stats = <>
      <span className="chip info">{K} 个起点</span>
      <span className="chip info">{hit} 个到达全局最优</span>
      <span className={`chip ${isGlobal(best.end) ? 'good' : 'bad'}`}>最好结果 f = {f(best.end).toFixed(3)}{isGlobal(best.end) ? '（全局）' : '（局部）'}</span>
    </>
  } else {
    layer = <>
      {sa.path.filter((_, i) => i % 4 === 0).map((x, i) => <Point key={i} x={x} y={f(x)} color={Theme.indigo} opacity={0.25} />)}
      <Point x={sa.best} y={sa.fb} color={isGlobal(sa.best) ? Theme.green : Theme.red} />
    </>
    const ups = sa.path.reduce((c, x, i) => (i > 0 && f(x) > f(sa.path[i - 1]) + 1e-9 ? c + 1 : c), 0)
    stats = <>
      <span className="chip info">600 次尝试，接受了 {ups} 次上坡移动</span>
      <span className={`chip ${isGlobal(sa.best) ? 'good' : 'bad'}`}>最好 x = {sa.best.toFixed(3)}，f = {sa.fb.toFixed(3)}</span>
    </>
  }

  return (
    <Widget title="局部搜索：起点决定命运" hint="“单起点”：拖橙色起点，看梯度下降滚进哪个谷（绿 = 全局最优，红 = 局部最优）。“多起点”：增加起点个数，看命中全局最优的比例。“模拟退火”：把温度 T₀ 调高，搜索会偶尔接受上坡移动、翻过小山。">
      <Tabs tabs={[{ value: 'single', label: '单起点 local search' }, { value: 'multi', label: '多起点 multi-start' }, { value: 'sa', label: '模拟退火 simulated annealing' }]} value={mode} set={setMode} />
      <Mafs viewBox={VIEW} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={false} />
        <Plot.OfX y={f} domain={[A, B]} color={Theme.blue} />
        <Point x={GLOBAL.x} y={GLOBAL.v - 0.25} color={Theme.green} opacity={0.4} />
        <Text x={GLOBAL.x} y={GLOBAL.v - 0.3} attach="s" size={12} color={Theme.green}>全局最优</Text>
        {layer}
        {mode !== 'multi' && p.element}
      </Mafs>
      <div className="wrow">
        {mode === 'multi' && <Slider label="起点数 K" value={K} set={setK} min={1} max={20} step={1} fmt={(v) => v.toFixed(0)} />}
        {mode === 'sa' && <Slider label={<M>{'T_0'}</M>} value={T0} set={setT0} min={0.01} max={2} step={0.01} />}
        {mode !== 'single' && <button className="wbtn" onClick={() => setSeed(seed + 1)}>换一组随机数</button>}
      </div>
      <div className="wstat">{stats}</div>
    </Widget>
  )
}

/* =====================================================================
   3. SCP：信赖域 + 凸化二阶近似（一维）
   ===================================================================== */
function scpRun(x0, rho, K = 25) {
  const it = [x0]
  let x = x0
  for (let k = 0; k < K; k++) {
    const g = df(x), P = Math.max(d2f(x), 0)
    const lo = Math.max(A, x - rho), hi = Math.min(B, x + rho)
    // 最小化 g d + ½ P d²，d ∈ [lo−x, hi−x]
    let d = P > 1e-9 ? -g / P : (g > 0 ? -Infinity : Infinity)
    const nx = Math.max(lo, Math.min(hi, x + d))
    it.push(nx)
    if (Math.abs(nx - x) < 1e-6) break
    x = nx
  }
  return it
}

export function Ch22SCP() {
  const [rho, setRho] = useState(0.5)
  const [k, setK] = useState(0)
  const p = useMovablePoint([1.5, f(1.5)], { color: Theme.orange, constrain: ([x]) => [clampX(x), f(clampX(x))] })
  const its = useMemo(() => scpRun(p.x, rho), [p.x, rho])
  const kk = Math.min(k, its.length - 2)
  const xk = its[Math.max(0, kk)], xn = its[Math.max(0, kk) + 1] ?? xk
  const H = d2f(xk), P = Math.max(H, 0), g = df(xk)
  const fhat = (x) => f(xk) + g * (x - xk) + 0.5 * P * (x - xk) ** 2
  const lo = Math.max(A, xk - rho), hi = Math.min(B, xk + rho)
  const last = its[its.length - 1]
  return (
    <Widget title="SCP：在信赖域里解一个凸近似" hint="拖橙色点选初始点 x⁽⁰⁾，按“下一步”。棕色曲线是二阶 Taylor 的凸部分 f̂（二阶导为负时被截成 0，只剩一条直线），灰色带是信赖域 [x⁽ᵏ⁾−ρ, x⁽ᵏ⁾+ρ]，绿点是 f̂ 在信赖域内的最小点 x⁽ᵏ⁺¹⁾。试试 ρ 很大和很小时的差别。">
      <Mafs viewBox={VIEW} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={false} />
        <Plot.Inequality x={{ '>=': () => lo, '<=': () => hi }} color={Theme.indigo} fillOpacity={0.12} strokeOpacity={0} />
        <Plot.OfX y={f} domain={[A, B]} color={Theme.blue} />
        <Plot.OfX y={fhat} domain={[Math.max(A, xk - 2.5), Math.min(B, xk + 2.5)]} color={Theme.violet} style="dashed" />
        {its.slice(0, kk + 1).map((x, i) => <Point key={i} x={x} y={f(x)} color={Theme.indigo} opacity={0.5} />)}
        <Point x={xk} y={f(xk)} color={Theme.blue} />
        <Point x={xn} y={fhat(xn)} color={Theme.green} />
        <Line.Segment point1={[xn, fhat(xn)]} point2={[xn, f(xn)]} color={Theme.green} style="dashed" />
        <Text x={xk} y={f(xk)} attach="n" size={13}>x⁽ᵏ⁾</Text>
        {k === 0 && p.element}
      </Mafs>
      <div className="wrow">
        <button className="wbtn primary" onClick={() => setK(Math.min(k + 1, its.length - 2))} disabled={k >= its.length - 2}>下一步 →</button>
        <button className="wbtn" onClick={() => setK(0)}>重置（可再拖起点）</button>
        <button className="wbtn" onClick={() => setK(its.length - 2)}>跑完</button>
        <Slider label={<M>{'\\rho'}</M>} value={rho} set={(v) => { setRho(v); setK(0) }} min={0.05} max={3} step={0.05} />
      </div>
      <div className="wstat">
        <span className="chip info">k = {Math.max(0, kk)}</span>
        <span className="chip info">f''(x⁽ᵏ⁾) = {H.toFixed(2)} → P = max(f'', 0) = {P.toFixed(2)}</span>
        <span className={`chip ${H < 0 ? 'bad' : 'good'}`}>{H < 0 ? '原二阶近似非凸，已截断' : '二阶近似本身就凸'}</span>
        <span className={`chip ${isGlobal(last) ? 'good' : 'bad'}`}>最终 x = {last.toFixed(3)}，f = {f(last).toFixed(3)}{isGlobal(last) ? '（全局）' : '（局部）'}</span>
      </div>
    </Widget>
  )
}
