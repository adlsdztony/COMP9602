// 冲刺路线（第 26–32 章）共用的交互组件
import { useEffect, useMemo, useState } from 'react'
import { Mafs, Plot, Point, Line, Text, Theme } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, M } from '../components/index.jsx'

const G2 = '#636366'

/* ---------- 过关检查清单（localStorage） ---------- */
export function Ch26Checkpoint({ id, items = [], title = '过关检查' }) {
  const key = `path-check-${id}`
  const [done, setDone] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key) || '{}') } catch { return {} }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(done)) } catch { /* ignore */ } }, [key, done])
  const n = items.filter((_, i) => done[i]).length
  return (
    <Widget title={title} hint="每一条都要做到“合上网页、在白纸上写得出来”才打勾。全部打勾再进入下一阶段。进度只保存在你的浏览器里。">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {items.map((t, i) => (
          <label key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
            <input type="checkbox" checked={!!done[i]} onChange={() => setDone({ ...done, [i]: !done[i] })} style={{ marginTop: 4 }} />
            <span style={{ textDecoration: done[i] ? 'line-through' : 'none', color: done[i] ? G2 : undefined }}>{t}</span>
          </label>
        ))}
      </div>
      <div className="wstat">
        <span className={`chip ${n === items.length ? 'good' : 'info'}`}>{n} / {items.length}{n === items.length ? '，可以进入下一阶段' : ''}</span>
        <button className="wbtn" onClick={() => setDone({})}>清空</button>
      </div>
    </Widget>
  )
}

/* ---------- LP 对偶练习器 ---------- */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
function newLP() {
  return { c: [ri(1, 6), ri(1, 6)], A: [[ri(1, 4), ri(1, 4)], [ri(1, 4), ri(1, 4)]], b: [ri(2, 8), ri(2, 8)] }
}
// 2D LP：在所有约束直线（含坐标轴）的交点里找可行且最优的顶点
function solve2D(obj, rows, sense, maximize) {
  // rows: [a1,a2,rhs]，sense: 'ge' | 'le'；另含 x≥0
  const lines = [...rows, [1, 0, 0], [0, 1, 0]]
  const feas = (x) => x[0] >= -1e-9 && x[1] >= -1e-9 && rows.every(([a1, a2, r]) => (sense === 'ge' ? a1 * x[0] + a2 * x[1] >= r - 1e-9 : a1 * x[0] + a2 * x[1] <= r + 1e-9))
  let best = null
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const [a, b, e] = lines[i], [c, d, f] = lines[j], det = a * d - b * c
    if (Math.abs(det) < 1e-12) continue
    const x = [(e * d - b * f) / det, (a * f - e * c) / det]
    if (!feas(x)) continue
    const v = obj[0] * x[0] + obj[1] * x[1]
    if (!best || (maximize ? v > best.v + 1e-12 : v < best.v - 1e-12)) best = { x, v }
  }
  return best
}
const fr = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(3).replace(/0+$/, ''))
export function Ch26LPDualDrill() {
  const [lp, setLp] = useState(newLP)
  const [step, setStep] = useState(0)
  const { c, A, b } = lp
  const p = useMemo(() => solve2D(c, [[...A[0], b[0]], [...A[1], b[1]]], 'ge', false), [lp])
  const d = useMemo(() => solve2D(b, [[A[0][0], A[1][0], c[0]], [A[0][1], A[1][1], c[1]]], 'le', true), [lp])
  const S = [
    { t: '① 标准形式（每条约束写成 “… ≤ 0”）', m: `${b[0]}-${A[0][0]}x_1-${A[0][1]}x_2\\le0\\ (\\lambda_1),\\quad ${b[1]}-${A[1][0]}x_1-${A[1][1]}x_2\\le0\\ (\\lambda_2),\\quad -x_1\\le0\\ (\\kappa_1),\\ -x_2\\le0\\ (\\kappa_2)` },
    { t: '② Lagrangian，并按变量归并', m: `L=(${c[0]}-${A[0][0]}\\lambda_1-${A[1][0]}\\lambda_2-\\kappa_1)x_1+(${c[1]}-${A[0][1]}\\lambda_1-${A[1][1]}\\lambda_2-\\kappa_2)x_2+${b[0]}\\lambda_1+${b[1]}\\lambda_2` },
    { t: '③ inf_x L 有限 ⇔ 两个系数都为 0；再消去 κ ≥ 0（“系数 − κ = 0, κ ≥ 0” ⇔ “系数 ≥ 0”）', m: `g(\\lambda)=${b[0]}\\lambda_1+${b[1]}\\lambda_2\\ \\text{ if }\\ ${A[0][0]}\\lambda_1+${A[1][0]}\\lambda_2\\le${c[0]},\\ ${A[0][1]}\\lambda_1+${A[1][1]}\\lambda_2\\le${c[1]};\\ \\text{else }-\\infty` },
    { t: '④ 对偶问题', m: `\\max\\ ${b[0]}\\lambda_1+${b[1]}\\lambda_2\\quad\\text{s.t.}\\ ${A[0][0]}\\lambda_1+${A[1][0]}\\lambda_2\\le${c[0]},\\ \\ ${A[0][1]}\\lambda_1+${A[1][1]}\\lambda_2\\le${c[1]},\\ \\ \\lambda\\succeq0` },
    { t: '⑤ 解出两边，检查强对偶 p* = d*', m: p && d ? `x^\\star=(${fr(p.x[0])},${fr(p.x[1])}),\\ p^\\star=${fr(p.v)}\\qquad\\lambda^\\star=(${fr(d.x[0])},${fr(d.x[1])}),\\ d^\\star=${fr(d.v)}` : '\\text{(数值求解失败，换一题)}' },
  ]
  return (
    <Widget title="LP 对偶练习器：随机出题，先自己写，再逐步对答案" hint="每次点“换一题”都会生成一个新的两变量 LP。先在纸上完整写出对偶，再一步步展开核对。目标：连续 3 题不看提示全对。第⑤步的数值让你检查 p* = d*（LP 的强对偶）。">
      <div style={{ padding: '6px 0 2px' }}>
        <M block>{`\\min\\ ${c[0]}x_1+${c[1]}x_2\\quad\\text{s.t.}\\ ${A[0][0]}x_1+${A[0][1]}x_2\\ge${b[0]},\\ \\ ${A[1][0]}x_1+${A[1][1]}x_2\\ge${b[1]},\\ \\ x_1,x_2\\ge0`}</M>
      </div>
      {S.slice(0, step).map((s, i) => (
        <div key={i} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
          <div style={{ fontSize: 13.5, color: G2 }}>{s.t}</div>
          <M block>{s.m}</M>
        </div>
      ))}
      <div className="wrow">
        <button className="wbtn primary" disabled={step >= S.length} onClick={() => setStep(step + 1)}>{step >= S.length ? '已全部展开' : `展开第 ${step + 1} 步`}</button>
        <button className="wbtn" onClick={() => { setLp(newLP()); setStep(0) }}>换一题</button>
      </div>
      {step >= S.length && p && d && (
        <div className="wstat"><span className={`chip ${Math.abs(p.v - d.v) < 1e-7 ? 'good' : 'bad'}`}>p* − d* = {fr(p.v - d.v)}（强对偶）</span></div>
      )}
    </Widget>
  )
}

/* ---------- KKT 练习器：投影到半平面 ---------- */
function newKKT() {
  let a, w, b
  do { a = [ri(-2, 3), ri(-2, 3)]; w = [ri(-2, 2), ri(-2, 2)]; b = ri(-2, 3) } while (w[0] === 0 && w[1] === 0)
  return { a, w, b }
}
export function Ch26KKTDrill() {
  const [q, setQ] = useState(newKKT)
  const [guess, setGuess] = useState('')
  const [show, setShow] = useState(false)
  const { a, w, b } = q
  const wa = w[0] * a[0] + w[1] * a[1], ww = w[0] * w[0] + w[1] * w[1]
  const lam = Math.max(0, (wa - b) / ww)
  const x = [a[0] - lam * w[0], a[1] - lam * w[1]]
  const g = parseFloat(guess)
  const right = !Number.isNaN(g) && Math.abs(g - lam) < 1e-2
  const lineY = (t) => (b - w[0] * t) / w[1]
  return (
    <Widget title="KKT 练习器：把点 a 投影到半平面 wᵀx ≤ b" hint="问题：min ½‖x − a‖² s.t. wᵀx ≤ b。先判断约束是否活跃（wᵀa 和 b 比大小），再用 KKT 求 λ*。把你算出的 λ* 填进框里检查，然后展开完整解答。灰色是可行半平面，绿点是 x*。">
      <div style={{ padding: '4px 0' }}>
        <M block>{`a=(${a[0]},${a[1]}),\\quad w=(${w[0]},${w[1]}),\\quad b=${b}`}</M>
      </div>
      <Mafs viewBox={{ x: [-4, 5], y: [-4, 5] }} height={280} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={1} />
        {w[1] !== 0
          ? <Plot.Inequality y={w[1] > 0 ? { '<=': lineY } : { '>=': lineY }} color={Theme.indigo} fillOpacity={0.1} />
          : <Plot.Inequality x={w[0] > 0 ? { '<=': () => b / w[0] } : { '>=': () => b / w[0] }} color={Theme.indigo} fillOpacity={0.1} />}
        <Point x={a[0]} y={a[1]} color={Theme.blue} />
        <Text x={a[0]} y={a[1]} attach="ne" size={13}>a</Text>
        {show && <><Line.Segment point1={a} point2={x} color={Theme.orange} /><Point x={x[0]} y={x[1]} color={Theme.green} /><Text x={x[0]} y={x[1]} attach="sw" size={13}>x*</Text></>}
      </Mafs>
      <div className="wrow">
        <label className="slider" style={{ gap: 8 }}><span className="slider-label">你的 λ* =</span>
          <input value={guess} onChange={(e) => setGuess(e.target.value)} style={{ width: 90, padding: '4px 8px', borderRadius: 8, border: '1px solid var(--line)' }} placeholder="如 0.5" /></label>
        {guess !== '' && <span className={`chip ${right ? 'good' : 'bad'}`}>{right ? '正确' : '不对，再想想'}</span>}
        <button className="wbtn primary" onClick={() => setShow(!show)}>{show ? '收起解答' : '展开解答'}</button>
        <button className="wbtn" onClick={() => { setQ(newKKT()); setGuess(''); setShow(false) }}>换一题</button>
      </div>
      {show && (
        <div style={{ borderTop: '1px solid var(--line)', marginTop: 10, paddingTop: 8 }}>
          <M block>{`\\text{KKT: } x-a+\\lambda w=0,\\ \\ \\lambda\\ge0,\\ \\ w^Tx\\le b,\\ \\ \\lambda(w^Tx-b)=0`}</M>
          <M block>{`w^Ta=${wa}\\ ${wa <= b ? '\\le' : '>'}\\ b=${b}\\ \\Rightarrow\\ ${wa <= b ? '\\text{a 已可行，约束不活跃，}\\lambda^\\star=0,\\ x^\\star=a' : `\\text{约束活跃：}\\ \\lambda^\\star=\\frac{w^Ta-b}{\\|w\\|^2}=\\frac{${wa - b}}{${ww}}=${fr(lam)}`}`}</M>
          <M block>{`x^\\star=a-\\lambda^\\star w=(${fr(x[0])},\\ ${fr(x[1])})`}</M>
        </div>
      )}
    </Widget>
  )
}

/* ---------- 一维对偶上升：min x² s.t. x ≥ 1 ---------- */
export function Ch26DualAscent1D() {
  const [alpha, setAlpha] = useState(1)
  const [K, setK] = useState(4)
  const seq = useMemo(() => {
    const out = []; let lam = 0
    for (let k = 0; k <= 30; k++) { const x = lam / 2; out.push({ lam, x, g: lam - lam * lam / 4 }); lam = Math.max(0, lam + alpha * (1 - x)) }
    return out
  }, [alpha])
  const cur = seq[K]
  return (
    <Widget title="对偶上升的全过程：min x² s.t. x ≥ 1" hint="g(λ) = λ − λ²/4 是凹函数（黑线），最大值 d* = 1 在 λ* = 2（绿色虚线 = p*）。每一步：x(λ) = λ/2（最小化 Lagrangian），再 λ ← (λ + α(1 − x))₊。拖动 k 看橙点沿 g 爬升；误差每步乘以 (1 − α/2)：α = 2 一步到位，α 大于 2 会在 λ* 两侧来回振荡，α 大于 4 发散。">
      <Mafs viewBox={{ x: [-0.5, 4.5], y: [-0.6, 1.4] }} height={260} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfX y={(l) => l - l * l / 4} color={Theme.blue} />
        <Plot.OfX y={() => 1} color={Theme.green} style="dashed" />
        {seq.slice(0, K + 1).map((s, i) => <Point key={i} x={s.lam} y={s.g} color={Theme.orange} opacity={i === K ? 1 : 0.35} />)}
      </Mafs>
      <div className="wrow">
        <Slider label="k" value={K} set={setK} min={0} max={30} step={1} fmt={(v) => v.toFixed(0)} />
        <Slider label="α" value={alpha} set={setAlpha} min={0.2} max={4.5} step={0.1} />
      </div>
      <div className="wstat">
        <span className="chip info">λ⁽ᵏ⁾ = {cur.lam.toFixed(4)}</span>
        <span className="chip info">x⁽ᵏ⁾ = λ/2 = {cur.x.toFixed(4)}</span>
        <span className={`chip ${cur.x >= 1 - 1e-3 ? 'good' : 'bad'}`}>约束残差 1 − x = {(1 - cur.x).toFixed(4)}</span>
        <span className="chip good">g(λ) = {cur.g.toFixed(4)} ≤ p* = 1</span>
      </div>
      <div style={{ overflowX: 'auto', marginTop: 8 }}>
        <table style={{ fontSize: 13, borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr>{['k', 'λ', 'x = λ/2', '1 − x', 'λ 新'].map((h) => <th key={h} style={{ textAlign: 'left', padding: '2px 8px', color: G2 }}>{h}</th>)}</tr></thead>
          <tbody>{seq.slice(0, Math.min(K + 1, 6)).map((s, i) => (
            <tr key={i}><td style={{ padding: '2px 8px' }}>{i}</td><td>{s.lam.toFixed(4)}</td><td>{s.x.toFixed(4)}</td><td>{(1 - s.x).toFixed(4)}</td><td>{seq[i + 1].lam.toFixed(4)}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </Widget>
  )
}
