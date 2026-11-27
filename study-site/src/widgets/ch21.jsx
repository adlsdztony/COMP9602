// 第 17 讲（站点 ch21）ADMM 交替方向乘子法 —— 交互组件
import { useState, useMemo, useEffect, useRef } from 'react'
import { Mafs, Plot, Point, Line, Polyline, Text, Theme, Vector, useMovablePoint } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, Tabs, M } from '../components/index.jsx'

// Mafs 外的 SVG 用中性配色（禁止蓝/紫）
const C = { ink: '#1d1d1f', gray: '#636366', light: '#aeaeb2', line: '#e5e5ea', orange: '#ff9500', red: '#ff3b30', green: '#34c759', brown: '#a2845e' }

/* ---------------- 通用：自动播放 ---------------- */
function useAutoPlay(playing, onTick, ms = 380) {
  const ref = useRef(onTick)
  ref.current = onTick
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => ref.current(), ms)
    return () => clearInterval(id)
  }, [playing, ms])
}

/* ---------------- 通用：折线图（y 可取对数） ---------------- */
function niceStep(range) {
  const raw = range / 4
  const mag = 10 ** Math.floor(Math.log10(raw))
  return [1, 2, 5, 10].find((m) => m * mag >= raw) * mag
}
function Chart({ series, x0 = 0, x1, y0, y1, yLog = true, xFmt = (v) => v, xTicks, xLabel, yLabel, height = 200, vlines = [], marks = [] }) {
  const W = 600, H = height, L = 52, R = 12, T = 12, B = 34
  const ty = (v) => {
    const c = Math.min(Math.max(v, y0), y1)
    return yLog ? Math.log10(c) : c
  }
  const Y0 = ty(y0), Y1 = ty(y1)
  const sx = (x) => L + ((x - x0) / (x1 - x0)) * (W - L - R)
  const sy = (y) => T + (1 - (ty(y) - Y0) / (Y1 - Y0)) * (H - T - B)
  const yt = []
  if (yLog) { for (let e = Math.ceil(Y0); e <= Math.floor(Y1); e++) yt.push([10 ** e, `1e${e}`]) }
  else { const s = niceStep(y1 - y0); for (let v = Math.ceil(y0 / s) * s; v <= y1 + 1e-9; v += s) yt.push([v, String(Math.round(v * 100) / 100)]) }
  const xt = xTicks || (() => { const s = niceStep(x1 - x0); const a = []; for (let v = Math.ceil(x0 / s) * s; v <= x1 + 1e-9; v += s) a.push(v); return a })()
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10, marginTop: 10 }}>
      {yt.map(([v, lab]) => (
        <g key={lab}>
          <line x1={L} x2={W - R} y1={sy(v)} y2={sy(v)} stroke="#f0f0f2" />
          <text x={L - 6} y={sy(v) + 4} fontSize="11" textAnchor="end" fill={C.gray}>{lab}</text>
        </g>
      ))}
      {xt.map((x) => <text key={x} x={sx(x)} y={H - B + 15} fontSize="11" textAnchor="middle" fill={C.gray}>{xFmt(x)}</text>)}
      <line x1={L} x2={L} y1={T} y2={H - B} stroke={C.light} />
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={C.light} />
      <text x={(L + W) / 2} y={H - 4} fontSize="12" textAnchor="middle" fill={C.gray}>{xLabel}</text>
      <text x={12} y={T + 8} fontSize="12" fill={C.gray}>{yLabel}</text>
      {vlines.map((v, i) => (
        <g key={'v' + i}>
          <line x1={sx(v.x)} x2={sx(v.x)} y1={T} y2={H - B} stroke={v.color || C.gray} strokeDasharray="4 4" />
          {v.label && <text x={sx(v.x) + 4} y={T + 22} fontSize="11" fill={v.color || C.gray}>{v.label}</text>}
        </g>
      ))}
      {series.map((s, i) => s.pts.length > 0 && (
        <polyline key={i} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeDasharray={s.dash ? '5 4' : undefined} opacity={s.opacity ?? 1}
          points={s.pts.filter((p) => Number.isFinite(p[1])).map((p) => `${sx(p[0])},${sy(p[1])}`).join(' ')} />
      ))}
      {marks.map((m, i) => <circle key={'m' + i} cx={sx(m.x)} cy={sy(m.y)} r={5} fill={m.color} />)}
      {series.filter((s) => s.label).map((s, i) => (
        <g key={'l' + i}>
          <line x1={W - 200} x2={W - 180} y1={T + 10 + i * 16} y2={T + 10 + i * 16} stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash ? '5 4' : undefined} />
          <text x={W - 175} y={T + 14 + i * 16} fontSize="11" fill={C.ink}>{s.label}</text>
        </g>
      ))}
    </svg>
  )
}

/* =====================================================================
   1. Dual ascent vs Method of multipliers vs ADMM：同一个 2D 小问题
   minimize f(x) + g(z)  s.t.  x + z = 1,   f(x) = ½(x−2)²
   ===================================================================== */
const RC = 1
const fProx = (v, t) => (2 * t + v) / (t + 1) // argmin ½(x−2)² + (x−v)²/(2t)
const soft = (v, k) => Math.sign(v) * Math.max(Math.abs(v) - k, 0)
const RACE_G = {
  quad: {
    label: 'g 严格凸：(z−1)²', tex: 'g(z)=(z-1)^2',
    prox: (v, t) => (2 * t + v) / (2 * t + 1),
    da: (y) => 1 - y / 2, // argmin (z−1)² + y z
    opt: [2 / 3, 1 / 3], yStar: 4 / 3,
    contour: { xy: (t) => [2 + Math.sqrt(8 / 3) * Math.cos(t), 1 + Math.sqrt(4 / 3) * Math.sin(t)], domain: [0, 2 * Math.PI] },
  },
  abs: {
    label: 'g 不可微：1.5|z|', tex: 'g(z)=1.5|z|',
    prox: (v, t) => soft(v, 1.5 * t),
    da: (y) => (Math.abs(y) < 1.5 ? 0 : null),
    opt: [1, 0], yStar: 1,
    contour2: true,
  },
  lin: {
    label: 'g 线性（不严格凸）：0.5z', tex: 'g(z)=0.5\\,z',
    prox: (v, t) => v - 0.5 * t,
    da: (y) => (Math.abs(y + 0.5) < 1e-12 ? 0 : null),
    opt: [2.5, -1.5], yStar: -0.5,
    contour: { xy: (t) => [2 + t, 2 * (-0.625 - (t * t) / 2)], domain: [-2.2, 2.2] },
  },
}

function runRace(G, alpha, rho, K) {
  const da = [], mm = [], ad = []
  let daFail = null
  // dual ascent（等价于这里的 dual decomposition：x、z 分开最小化 L）
  let y = 0
  for (let k = 0; k < K; k++) {
    const x = 2 - y
    const z = G.da(y)
    if (z === null) { daFail = 'unbounded'; break }
    y = y + alpha * (x + z - RC)
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) { daFail = 'diverge'; break }
    da.push({ x, z, y, r: Math.abs(x + z - RC) })
  }
  // method of multipliers：每步对 (x,z) 联合最小化 L_ρ（内部用块坐标下降精确求解）
  y = 0
  let xi = 0, zi = 0
  for (let k = 0; k < K; k++) {
    for (let j = 0; j < 400; j++) {
      xi = fProx(RC - zi - y / rho, 1 / rho)
      zi = G.prox(RC - xi - y / rho, 1 / rho)
    }
    y = y + rho * (xi + zi - RC)
    mm.push({ x: xi, z: zi, y, r: Math.abs(xi + zi - RC) })
  }
  // ADMM：x、z 各最小化一次就更新 y
  y = 0
  let z = 0
  for (let k = 0; k < K; k++) {
    const x = fProx(RC - z - y / rho, 1 / rho)
    z = G.prox(RC - x - y / rho, 1 / rho)
    y = y + rho * (x + z - RC)
    ad.push({ x, z, y, r: Math.abs(x + z - RC) })
  }
  return { da, mm, ad, daFail }
}

export function Ch21MethodRace() {
  const [which, setWhich] = useState('quad')
  const [alpha, setAlpha] = useState(0.5)
  const [rho, setRho] = useState(1)
  const [k, setK] = useState(1)
  const [playing, setPlaying] = useState(false)
  const K = 40
  const G = RACE_G[which]
  const res = useMemo(() => runRace(G, alpha, rho, K), [which, alpha, rho])
  useAutoPlay(playing, () => setK((v) => { if (v >= K) { setPlaying(false); return v } return v + 1 }))
  const pts = (arr) => [[0, 0], ...arr.slice(0, k).map((s) => [s.x, s.z])]
  const cur = (arr) => arr[Math.min(k, arr.length) - 1]
  const dA = cur(res.da), mM = cur(res.mm), aD = cur(res.ad)
  const inView = (p) => Math.abs(p[0]) < 30 && Math.abs(p[1]) < 30
  const fmt = (v) => (v === undefined ? '—' : Math.abs(v) > 999 ? v.toExponential(1) : v.toFixed(3))
  return (
    <Widget title="三种方法同台：dual ascent / method of multipliers / ADMM"
      hint="问题：minimize ½(x−2)² + g(z)，约束 x + z = 1（图中斜线）。三条路径都从 y⁰ = 0 出发。先按“单步”看几轮：乘子法（绿）每步都要把 (x,z) 联合最小化，ADMM（黑）只让 x、z 各动一次。然后切到“g 线性”，看 dual ascent（橙）为什么根本动不了；再把 α 调到 1.5 以上看它振荡发散。">
      <Tabs tabs={Object.entries(RACE_G).map(([v, o]) => ({ value: v, label: o.label }))} value={which} set={(v) => { setWhich(v); setK(1); setPlaying(false) }} />
      <Mafs viewBox={{ x: [-1, 3.6], y: [-2.3, 1.9] }} height={330} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Line.ThroughPoints point1={[0, RC]} point2={[RC, 0]} color={Theme.indigo} weight={2} />
        {G.contour && <Plot.Parametric xy={G.contour.xy} domain={G.contour.domain} color={Theme.indigo} opacity={0.45} weight={1.2} />}
        {G.contour2 && <Plot.Parametric xy={(t) => [2 + t, (0.5 - 0.5 * t * t) / 1.5]} domain={[-1, 1]} color={Theme.indigo} opacity={0.45} weight={1.2} />}
        {G.contour2 && <Plot.Parametric xy={(t) => [2 + t, -(0.5 - 0.5 * t * t) / 1.5]} domain={[-1, 1]} color={Theme.indigo} opacity={0.45} weight={1.2} />}
        <Text x={3.2} y={-2.0} size={12} color={Theme.indigo}>x+z=1</Text>
        {res.da.length > 0 && <Polyline points={pts(res.da).filter(inView)} color={Theme.orange} weight={2} />}
        <Polyline points={pts(res.mm)} color={Theme.green} weight={2} />
        <Polyline points={pts(res.ad)} color={Theme.blue} weight={2} />
        {dA && inView([dA.x, dA.z]) && <Point x={dA.x} y={dA.z} color={Theme.orange} />}
        {mM && <Point x={mM.x} y={mM.z} color={Theme.green} />}
        {aD && <Point x={aD.x} y={aD.z} color={Theme.blue} />}
        <Point x={G.opt[0]} y={G.opt[1]} color={Theme.red} />
        <Text x={G.opt[0]} y={G.opt[1]} attach="ne" size={13} color={Theme.red}>(x*, z*)</Text>
      </Mafs>
      <div className="wrow">
        <Slider label="dual ascent 步长 α" value={alpha} set={(v) => { setAlpha(v) }} min={0.05} max={2.5} step={0.05} />
        <Slider label={<M>{'\\rho'}</M>} value={rho} set={setRho} min={0.1} max={5} step={0.05} />
      </div>
      <div className="wrow">
        <button className="wbtn primary" onClick={() => setK(Math.min(K, k + 1))}>单步</button>
        <button className="wbtn" onClick={() => setPlaying(!playing)}>{playing ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => { setK(1); setPlaying(false) }}>重置</button>
        <span className="chip info">迭代 k = {k}</span>
      </div>
      <div className="wstat">
        <span className="chip info">真解：x* = {G.opt[0].toFixed(3)}, z* = {G.opt[1].toFixed(3)}, y* = {G.yStar.toFixed(3)}</span>
      </div>
      <div className="wstat">
        {res.daFail === 'unbounded' && res.da.length < k
          ? <span className="chip bad">dual ascent：z-最小化 inf_z [g(z)+y z] = −∞，argmin 不存在，算法在第 {res.da.length + 1} 步卡死</span>
          : res.daFail === 'diverge' && res.da.length < k
            ? <span className="chip bad">dual ascent：步长太大，y 发散</span>
            : <span className={'chip ' + (dA && dA.r < 1e-3 ? 'good' : 'info')}>dual ascent：y = {fmt(dA?.y)}，残差 |x+z−1| = {fmt(dA?.r)}</span>}
        <span className={'chip ' + (mM.r < 1e-3 ? 'good' : 'info')}>乘子法：y = {fmt(mM.y)}，残差 = {fmt(mM.r)}</span>
        <span className={'chip ' + (aD.r < 1e-3 ? 'good' : 'info')}>ADMM：y = {fmt(aD.y)}，残差 = {fmt(aD.r)}</span>
      </div>
      <Chart x0={1} x1={K} y0={1e-8} y1={100} xLabel="迭代 k" yLabel="原始残差 |x+z−1|"
        series={[
          { pts: res.da.slice(0, k).map((s, i) => [i + 1, s.r]), color: C.orange, label: 'dual ascent' },
          { pts: res.mm.slice(0, k).map((s, i) => [i + 1, s.r]), color: C.green, label: 'method of multipliers' },
          { pts: res.ad.slice(0, k).map((s, i) => [i + 1, s.r]), color: C.ink, label: 'ADMM' },
        ]} />
    </Widget>
  )
}

/* =====================================================================
   2. 对偶分解 = 价格协调：scatter y → 并行求 x_i → gather Σx_i → 更新 y
   agent i 成本 ½ w_i (x_i − d_i)²，资源约束 Σ x_i = b
   ===================================================================== */
const DD = { w: [1, 2, 4], d: [3, 2, 4], b: 6 }
const DD_S = DD.w.reduce((s, w) => s + 1 / w, 0) // Σ 1/w_i = 1.75
const DD_PHASES = ['① scatter：协调者把价格 yᵏ 发给每个 agent', '② 并行：每个 agent 求 xᵢ = argmin Lᵢ(xᵢ, yᵏ)', '③ gather：协调者收回 Aᵢxᵢ（这里就是 xᵢ）并求和', '④ 协调者更新 yᵏ⁺¹ = yᵏ + α(Σxᵢ − b)']

export function Ch21DualDecomp() {
  const [alpha, setAlpha] = useState(0.4)
  const [step, setStep] = useState(0) // 总子步数 = 4k + phase
  const [playing, setPlaying] = useState(false)
  const K = 30
  const hist = useMemo(() => {
    const H = [{ y: 0 }]
    let y = 0
    for (let k = 0; k < K; k++) {
      const x = DD.w.map((w, i) => DD.d[i] - y / w)
      const sum = x.reduce((a, b) => a + b, 0)
      const yn = y + alpha * (sum - DD.b)
      H[k] = { y, x, sum, yn }
      y = yn
    }
    return H
  }, [alpha])
  useAutoPlay(playing, () => setStep((v) => { if (v >= 4 * K - 1) { setPlaying(false); return v } return v + 1 }), 420)
  const k = Math.floor(step / 4), phase = step % 4
  const s = hist[k]
  const yStar = (DD.d.reduce((a, b) => a + b, 0) - DD.b) / DD_S
  const showX = phase >= 1, showSum = phase >= 2, showYn = phase >= 3
  const W = 600, H = 250
  const hub = [300, 52]
  const ag = [[110, 190], [300, 190], [490, 190]]
  const bar = (v) => Math.max(-60, Math.min(60, v * 12))
  const crit = 2 / DD_S
  const resid = hist.slice(0, k + (phase >= 2 ? 1 : 0)).map((h, i) => [i, Math.abs(h.sum - DD.b)])
  return (
    <Widget title="对偶分解 = 用价格协调 Dual decomposition"
      hint="三个 agent 各有成本 ½wᵢ(xᵢ−dᵢ)²，共同约束 x₁+x₂+x₃ = 6。按“下一子步”看一轮的四个动作：scatter → 并行求解 → gather → 更新价格 y。y 像价格：总需求超过 6 就涨价，各 agent 自动少要一点。试试把 α 调过 1.14，看价格来回振荡直至发散。">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', background: '#fff', border: `1px solid ${C.line}`, borderRadius: 10 }}>
        <defs>
          <marker id="ch21arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill={C.gray} /></marker>
        </defs>
        {ag.map((a, i) => {
          const down = phase === 0, up = phase === 2
          return (
            <g key={i}>
              <line x1={hub[0]} y1={hub[1] + 26} x2={a[0]} y2={a[1] - 34} stroke={down || up ? C.orange : C.line} strokeWidth={down || up ? 2.5 : 1.5}
                markerEnd={down ? 'url(#ch21arr)' : undefined} markerStart={up ? 'url(#ch21arr)' : undefined} />
              {down && <text x={(hub[0] + a[0]) / 2 + (i === 1 ? 8 : 0)} y={(hub[1] + a[1]) / 2} fontSize="12" fill={C.orange}>yᵏ = {s.y.toFixed(2)}</text>}
              {up && showX && <text x={(hub[0] + a[0]) / 2 + (i === 1 ? 8 : 0)} y={(hub[1] + a[1]) / 2} fontSize="12" fill={C.orange}>x{i + 1} = {s.x[i].toFixed(2)}</text>}
            </g>
          )
        })}
        <rect x={hub[0] - 90} y={hub[1] - 26} width={180} height={52} rx={12} fill={phase === 3 ? '#fff4e5' : '#f5f5f7'} stroke={phase === 3 ? C.orange : C.light} />
        <text x={hub[0]} y={hub[1] - 6} fontSize="13" textAnchor="middle" fill={C.ink}>协调者（对偶变量 y）</text>
        <text x={hub[0]} y={hub[1] + 14} fontSize="13" textAnchor="middle" fill={C.ink}>
          {showYn ? `y: ${s.y.toFixed(3)} → ${s.yn.toFixed(3)}` : showSum ? `Σxᵢ = ${s.sum.toFixed(3)}（目标 6）` : `yᵏ = ${s.y.toFixed(3)}`}
        </text>
        {ag.map((a, i) => (
          <g key={'a' + i}>
            <rect x={a[0] - 70} y={a[1] - 34} width={140} height={70} rx={12} fill={phase === 1 ? '#fff4e5' : '#f5f5f7'} stroke={phase === 1 ? C.orange : C.light} />
            <text x={a[0]} y={a[1] - 16} fontSize="12" textAnchor="middle" fill={C.gray}>agent {i + 1}：w={DD.w[i]}, d={DD.d[i]}</text>
            <line x1={a[0] - 60} x2={a[0] + 60} y1={a[1] + 14} y2={a[1] + 14} stroke={C.light} />
            <line x1={a[0]} x2={a[0]} y1={a[1] + 8} y2={a[1] + 20} stroke={C.light} />
            {showX && <rect x={bar(s.x[i]) >= 0 ? a[0] : a[0] + bar(s.x[i])} y={a[1] + 9} width={Math.abs(bar(s.x[i]))} height={10} rx={3} fill={C.ink} opacity={0.75} />}
            <text x={a[0]} y={a[1] + 4} fontSize="13" textAnchor="middle" fill={C.ink}>{showX ? `xᵢ = ${s.x[i].toFixed(3)}` : 'xᵢ = ?'}</text>
          </g>
        ))}
      </svg>
      <div className="wrow">
        <Slider label="步长 α" value={alpha} set={(v) => { setAlpha(v) }} min={0.05} max={1.4} step={0.01} />
      </div>
      <div className="wrow">
        <button className="wbtn primary" onClick={() => setStep(Math.min(4 * K - 1, step + 1))}>下一子步</button>
        <button className="wbtn" onClick={() => setStep(Math.min(4 * K - 1, 4 * (k + 1)))}>下一整轮</button>
        <button className="wbtn" onClick={() => setPlaying(!playing)}>{playing ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => { setStep(0); setPlaying(false) }}>重置</button>
      </div>
      <div className="wstat">
        <span className="chip info">第 {k} 轮 · {DD_PHASES[phase]}</span>
      </div>
      <div className="wstat">
        <span className="chip info">最优价格 y* = {yStar.toFixed(3)}</span>
        <span className={'chip ' + (alpha < crit ? 'good' : 'bad')}>{alpha < crit ? `α = ${alpha.toFixed(2)} < 2/Σ(1/wᵢ) = ${crit.toFixed(2)}：收敛` : `α = ${alpha.toFixed(2)} ≥ ${crit.toFixed(2)}：振荡/发散`}</span>
      </div>
      <Chart x0={0} x1={K} y0={1e-6} y1={1e3} xLabel="轮次 k" yLabel="|Σxᵢ − b|" series={[{ pts: resid, color: C.orange, label: '原始残差（供需差）' }]} />
    </Widget>
  )
}

/* =====================================================================
   3. ρ 对 ADMM 收敛的影响：lasso（scaled form）
   minimize ½‖Dx − d‖² + λ‖z‖₁  s.t.  x − z = 0
   ===================================================================== */
function lcg(seed) {
  let s = seed
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
}
function solveLin(Ain, bin) {
  const n = bin.length
  const A = Ain.map((r) => [...r]), b = [...bin]
  for (let i = 0; i < n; i++) {
    let p = i
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r
    ;[A[i], A[p]] = [A[p], A[i]];[b[i], b[p]] = [b[p], b[i]]
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / A[i][i]
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]
      b[r] -= f * b[i]
    }
  }
  const x = new Array(n).fill(0)
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i]
    for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]
    x[i] = s / A[i][i]
  }
  return x
}
const nrm = (v) => Math.sqrt(v.reduce((s, a) => s + a * a, 0))
const LASSO = (() => {
  const rnd = lcg(20261117)
  const gauss = () => { const u = rnd() || 1e-9, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  const m = 14, n = 6
  const D = Array.from({ length: m }, () => Array.from({ length: n }, () => gauss()))
  const xt = [1.5, 0, -2, 0, 0, 0.8]
  const d = D.map((row) => row.reduce((s, v, j) => s + v * xt[j], 0) + 0.3 * gauss())
  const DtD = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => D.reduce((s, r) => s + r[i] * r[j], 0)))
  const Dtd = Array.from({ length: n }, (_, i) => D.reduce((s, r, k) => s + r[i] * d[k], 0))
  const lam = 0.2 * Math.max(...Dtd.map(Math.abs))
  return { n, DtD, Dtd, lam, xt }
})()
const EPS_ABS = 1e-4, EPS_REL = 1e-3
function runLasso(rho, K) {
  const { n, DtD, Dtd, lam } = LASSO
  const M = DtD.map((r, i) => r.map((v, j) => v + (i === j ? rho : 0)))
  let x = new Array(n).fill(0), z = new Array(n).fill(0), u = new Array(n).fill(0)
  const r = [], s = [], ep = [], ed = []
  let stop = null
  for (let k = 1; k <= K; k++) {
    x = solveLin(M, Dtd.map((v, i) => v + rho * (z[i] - u[i])))
    const zold = z
    z = x.map((v, i) => soft(v + u[i], lam / rho))
    u = u.map((v, i) => v + x[i] - z[i])
    const rk = nrm(x.map((v, i) => v - z[i]))
    const sk = rho * nrm(z.map((v, i) => v - zold[i]))
    const epri = Math.sqrt(n) * EPS_ABS + EPS_REL * Math.max(nrm(x), nrm(z))
    const edual = Math.sqrt(n) * EPS_ABS + EPS_REL * rho * nrm(u)
    r.push([k, rk]); s.push([k, sk]); ep.push([k, epri]); ed.push([k, edual])
    if (stop === null && rk <= epri && sk <= edual) stop = k
  }
  return { r, s, ep, ed, stop, x, z }
}
const RHO_GRID = Array.from({ length: 41 }, (_, i) => -2 + i * 0.1)
const LASSO_KMAX = 400
const SWEEP = RHO_GRID.map((lr) => [lr, runLasso(10 ** lr, LASSO_KMAX).stop ?? LASSO_KMAX])

export function Ch21RhoResiduals() {
  const [lr, setLr] = useState(0)
  const rho = 10 ** lr
  const K = 150
  const res = useMemo(() => runLasso(rho, LASSO_KMAX), [lr])
  const show = (arr) => arr.slice(0, K)
  const stop = res.stop
  const best = SWEEP.reduce((a, b) => (b[1] < a[1] ? b : a))
  return (
    <Widget title="调 ρ：primal / dual residual 的拉锯"
      hint="lasso 问题用 scaled ADMM 求解（x 步解线性方程，z 步软阈值）。拖动 log₁₀ρ：ρ 很大时黑线（primal residual）很快掉下去、橙线（dual residual）却降不下来；ρ 很小时反过来。虚线是停止阈值 ε，两条线都低于各自阈值时停止（竖线）。下图是“停止所需迭代数 vs ρ”，呈 U 形。">
      <div className="wrow">
        <Slider label={<span>log₁₀ <M>{'\\rho'}</M></span>} value={lr} set={setLr} min={-2} max={2} step={0.1} fmt={(v) => `${v.toFixed(1)}（ρ = ${(10 ** v).toPrecision(3)}）`} />
        <button className="wbtn" onClick={() => setLr(best[0])}>跳到最快的 ρ</button>
      </div>
      <Chart x0={1} x1={K} y0={1e-7} y1={100} xLabel="迭代 k" yLabel="残差（对数）"
        vlines={stop && stop <= K ? [{ x: stop, label: `停止 k=${stop}`, color: C.green }] : []}
        series={[
          { pts: show(res.r), color: C.ink, label: '‖rᵏ‖ primal residual' },
          { pts: show(res.s), color: C.orange, label: '‖sᵏ‖ dual residual' },
          { pts: show(res.ep), color: C.ink, dash: true, width: 1.2, opacity: 0.6, label: 'ε_pri' },
          { pts: show(res.ed), color: C.orange, dash: true, width: 1.2, opacity: 0.6, label: 'ε_dual' },
        ]} />
      <Chart x0={-2} x1={2} y0={0} y1={LASSO_KMAX} yLog={false} xTicks={[-2, -1, 0, 1, 2]} xFmt={(v) => (10 ** v).toString()} xLabel="ρ（对数刻度）" yLabel="停止所需迭代数" height={170}
        series={[{ pts: SWEEP, color: C.gray }]} marks={[{ x: lr, y: stop ?? LASSO_KMAX, color: C.orange }]} />
      <div className="wstat">
        <span className="chip info">ρ = {rho.toPrecision(3)}</span>
        <span className={'chip ' + (stop ? 'good' : 'bad')}>{stop ? `第 ${stop} 步满足停止准则` : `${LASSO_KMAX} 步内未满足停止准则`}</span>
        <span className="chip info">最快：ρ ≈ {(10 ** best[0]).toPrecision(2)}，{best[1]} 步</span>
      </div>
      <div className="wstat">
        <span className="chip info">z（稀疏解）= ({res.z.map((v) => (Math.abs(v) < 1e-9 ? '0' : v.toFixed(2))).join(', ')})</span>
        <span className="chip info">生成数据用的真值 = ({LASSO.xt.join(', ')})</span>
      </div>
    </Widget>
  )
}

/* =====================================================================
   4. Consensus ADMM：gather → 平均 → scatter → 本地更新
   f_i(x) = ½ w_i ‖x − a_i‖²，x ∈ R²
   ===================================================================== */
const CW = [1, 2, 0.6, 1.5]
const CCOL = [Theme.blue, Theme.orange, Theme.green, Theme.red]
const CPH = ['① 本地并行：xᵢᵏ⁺¹ = argmin fᵢ(xᵢ) + yᵢᵀ(xᵢ − x̄ᵏ) + (ρ/2)‖xᵢ − x̄ᵏ‖²', '② gather：中心节点收集 xᵢᵏ⁺¹ 并求平均 x̄ᵏ⁺¹', '③ scatter x̄ᵏ⁺¹，各节点本地更新 yᵢᵏ⁺¹ = yᵢᵏ + ρ(xᵢᵏ⁺¹ − x̄ᵏ⁺¹)']
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const sc = (a, t) => [a[0] * t, a[1] * t]
const mean = (ps) => sc(ps.reduce(add, [0, 0]), 1 / ps.length)

export function Ch21Consensus() {
  const p0 = useMovablePoint([-2.6, 1.3], { color: Theme.blue })
  const p1 = useMovablePoint([2.2, 1.8], { color: Theme.orange })
  const p2 = useMovablePoint([2.5, -1.5], { color: Theme.green })
  const p3 = useMovablePoint([-1.0, -1.9], { color: Theme.red })
  const A = [p0.point, p1.point, p2.point, p3.point]
  const [rho, setRho] = useState(0.6)
  const [step, setStep] = useState(0) // 3k + phase
  const [playing, setPlaying] = useState(false)
  const K = 40
  const key = A.flat().map((v) => v.toFixed(3)).join(',')
  const hist = useMemo(() => {
    let x = A.map((a) => [...a])
    let y = A.map(() => [0, 0])
    let xbar = mean(x)
    const H = [{ x, y, xbar }]
    for (let k = 0; k < K; k++) {
      const xn = x.map((_, i) => sc(add(add(sc(A[i], CW[i]), sc(y[i], -1)), sc(xbar, rho)), 1 / (CW[i] + rho)))
      const xb = mean(xn)
      const yn = y.map((yi, i) => add(yi, sc(add(xn[i], sc(xb, -1)), rho)))
      H.push({ x: xn, y: yn, xbar: xb })
      x = xn; y = yn; xbar = xb
    }
    return H
  }, [key, rho])
  useAutoPlay(playing, () => setStep((v) => { if (v >= 3 * K - 1) { setPlaying(false); return v } return v + 1 }), 330)
  const k = Math.floor(step / 3) + 1, phase = step % 3
  const S = hist[k], P = hist[k - 1]
  const xbarShown = phase >= 1 ? S.xbar : P.xbar
  const yShown = phase >= 2 ? S.y : P.y
  const sumY = yShown.reduce(add, [0, 0])
  const wsum = CW.reduce((a, b) => a + b, 0)
  const xstar = sc(A.reduce((s, a, i) => add(s, sc(a, CW[i])), [0, 0]), 1 / wsum)
  const plainMean = mean(A)
  const prim = hist.slice(1, k + 1).map((h, i) => [i + 1, Math.sqrt(h.x.reduce((s, xi) => s + (xi[0] - h.xbar[0]) ** 2 + (xi[1] - h.xbar[1]) ** 2, 0))])
  const dual = hist.slice(1, k + 1).map((h, i) => [i + 1, rho * Math.sqrt(4) * Math.hypot(h.xbar[0] - hist[i].xbar[0], h.xbar[1] - hist[i].xbar[1])])
  const dist = Math.hypot(S.xbar[0] - xstar[0], S.xbar[1] - xstar[1])
  return (
    <Widget title="Consensus ADMM：四个 GPU 达成共识"
      hint="四个 agent（相当于四块 GPU），各自的损失 fᵢ(x) = ½wᵢ‖x − aᵢ‖²，权重 w = (1, 2, 0.6, 1.5)。可拖动目标点 aᵢ（空心可拖点）。按“下一子步”看一轮三步：本地更新 xᵢ → gather 求平均 x̄ → scatter 后更新 yᵢ。注意：x̄ 最后收敛到加权平均（红色 x*），不是 aᵢ 的简单平均（灰点）；橙色箭头是 yᵢ，收敛时它们像四股“拉力”且 Σyᵢ = 0。">
      <Mafs viewBox={{ x: [-3.6, 3.6], y: [-2.6, 2.6] }} height={330} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        {hist[0].x.map((_, i) => (
          <Polyline key={'t' + i} points={hist.slice(0, k + 1).map((h) => h.x[i])} color={CCOL[i]} weight={1.5} opacity={0.5} />
        ))}
        <Point x={plainMean[0]} y={plainMean[1]} color={Theme.indigo} />
        <Point x={xstar[0]} y={xstar[1]} color={Theme.red} opacity={0.6} />
        <Text x={xstar[0]} y={xstar[1]} attach="se" size={12} color={Theme.red}>x*</Text>
        {phase === 1 && S.x.map((xi, i) => <Line.Segment key={'g' + i} point1={xi} point2={S.xbar} color={Theme.indigo} style="dashed" weight={1.2} />)}
        {phase === 2 && S.x.map((xi, i) => {
          const tip = add(xi, sc(yShown[i], 0.35))
          return Math.hypot(yShown[i][0], yShown[i][1]) > 1e-3 ? <Vector key={'y' + i} tail={xi} tip={tip} color={Theme.orange} weight={2} /> : null
        })}
        {(phase === 0 ? S.x : S.x).map((xi, i) => <Point key={'x' + i} x={xi[0]} y={xi[1]} color={CCOL[i]} />)}
        <Point x={xbarShown[0]} y={xbarShown[1]} color={Theme.blue} />
        <Text x={xbarShown[0]} y={xbarShown[1]} attach="nw" size={13}>x̄</Text>
        {p0.element}{p1.element}{p2.element}{p3.element}
      </Mafs>
      <div className="wrow">
        <Slider label={<M>{'\\rho'}</M>} value={rho} set={setRho} min={0.1} max={5} step={0.05} />
      </div>
      <div className="wrow">
        <button className="wbtn primary" onClick={() => setStep(Math.min(3 * K - 1, step + 1))}>下一子步</button>
        <button className="wbtn" onClick={() => setStep(Math.min(3 * K - 1, 3 * k))}>下一整轮</button>
        <button className="wbtn" onClick={() => setPlaying(!playing)}>{playing ? '暂停' : '自动运行'}</button>
        <button className="wbtn" onClick={() => { setStep(0); setPlaying(false) }}>重置</button>
      </div>
      <div className="wstat"><span className="chip info">第 {k} 轮 · {CPH[phase]}</span></div>
      <div className="wstat">
        <span className="chip info">Σyᵢ = ({sumY[0].toFixed(4)}, {sumY[1].toFixed(4)})</span>
        <span className={'chip ' + (dist < 1e-3 ? 'good' : 'info')}>‖x̄ − x*‖ = {dist.toExponential(2)}</span>
        <span className="chip info">加权平均 x* = ({xstar[0].toFixed(2)}, {xstar[1].toFixed(2)})；简单平均 = ({plainMean[0].toFixed(2)}, {plainMean[1].toFixed(2)})</span>
      </div>
      <Chart x0={1} x1={K} y0={1e-8} y1={100} xLabel="轮次 k" yLabel="残差（对数）"
        series={[
          { pts: prim, color: C.ink, label: 'primal：√Σ‖xᵢ − x̄‖²' },
          { pts: dual, color: C.orange, label: 'dual：ρ√N‖x̄ᵏ − x̄ᵏ⁻¹‖' },
        ]} />
    </Widget>
  )
}
