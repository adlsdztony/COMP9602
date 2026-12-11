// 专题：对偶函数全题型（ch33）的交互组件
import { useMemo, useState } from 'react'
import { Mafs, Plot, Point, Theme } from 'mafs'
import { Coordinates } from './coordinates.jsx'
import { Widget, Slider, Tabs, M } from '../components/index.jsx'

const G2 = '#636366'
const fmt = (v, d = 3) => {
  if (v === Infinity) return '+∞'
  if (v === -Infinity) return '−∞'
  if (!Number.isFinite(v)) return '—'
  if (Math.abs(v) < 5e-10) return '0'
  return v.toFixed(d).replace(/\.?0+$/, '').replace('-', '−')
}
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0)

/* =====================================================================
   1. inf 工具箱实验室：拖动系数，看 inf 什么时候有限、什么时候是 −∞
   ===================================================================== */
const BLOCKS = [
  {
    key: 'lin', label: 'c·x', tex: 'c\\,x,\\quad x\\in\\mathbb R', dom: [-4, 4], params: ['c'],
    f: (x, p) => p.c * x,
    inf: (p) => (Math.abs(p.c) < 1e-9
      ? { v: 0, x: 0, why: 'c = 0：函数恒为 0，inf = 0（任何 x 都是最小点）' }
      : { v: -Infinity, why: `c ≠ 0：让 x → ${p.c > 0 ? '−∞' : '+∞'}，c·x → −∞` }),
    dual: '在 g 里变成等式约束：x 的系数必须 = 0',
  },
  {
    key: 'linpos', label: 'c·x，x ≥ 0', tex: 'c\\,x,\\quad x\\ge0', dom: [0, 4], params: ['c'],
    f: (x, p) => p.c * x,
    inf: (p) => (p.c >= -1e-9
      ? { v: 0, x: 0, why: 'c ≥ 0：函数在 x ≥ 0 上不下降，最小值在 x = 0，等于 0' }
      : { v: -Infinity, why: 'c 小于 0：让 x → +∞，c·x → −∞' }),
    dual: '在 g 里变成不等式约束：系数 ≥ 0（这就是“消去松弛乘子”）',
  },
  {
    key: 'box', label: 'c·x，−1 ≤ x ≤ 1', tex: 'c\\,x,\\quad -1\\le x\\le1', dom: [-1, 1], params: ['c'],
    f: (x, p) => p.c * x,
    inf: (p) => ({ v: -Math.abs(p.c), x: Math.abs(p.c) < 1e-9 ? 0 : -sgn(p.c), why: '盒子是有界集合，线性函数的最小值在端点 x = −sign(c)，值 = −|c|' }),
    dual: '永远有限，g 里出现 −|c|（多维就是 −‖c‖₁）：对偶无约束但不光滑',
  },
  {
    key: 'quad', label: 'a·x² + c·x', tex: 'a\\,x^2+c\\,x,\\quad x\\in\\mathbb R', dom: [-4, 4], params: ['a', 'c'],
    f: (x, p) => p.a * x * x + p.c * x,
    inf: (p) => {
      if (p.a > 1e-9) return { v: -p.c * p.c / (4 * p.a), x: -p.c / (2 * p.a), why: 'a > 0：开口向上，令导数 2ax + c = 0 得 x = −c/(2a)，值 = −c²/(4a)' }
      if (Math.abs(p.a) < 1e-9) return Math.abs(p.c) < 1e-9 ? { v: 0, x: 0, why: 'a = 0 且 c = 0：恒为 0' } : { v: -Infinity, why: 'a = 0：退化成线性，c ≠ 0 就是 −∞' }
      return { v: -Infinity, why: 'a 小于 0：开口向下，x → ±∞ 时 → −∞' }
    },
    dual: '矩阵版：xᵀMx + cᵀx，M ≻ 0 时 = −¼cᵀM⁻¹c；M 不是半正定就 −∞（产生 LMI 约束）',
  },
  {
    key: 'neglog', label: '−log x + c·x', tex: '-\\log x+c\\,x,\\quad x>0', dom: [0.02, 4], params: ['c'],
    f: (x, p) => -Math.log(x) + p.c * x,
    inf: (p) => (p.c > 1e-9
      ? { v: 1 + Math.log(p.c), x: 1 / p.c, why: 'c > 0：导数 −1/x + c = 0 得 x = 1/c，值 = 1 + log c' }
      : { v: -Infinity, why: 'c ≤ 0：x → +∞ 时 −log x → −∞，c·x 也不往上拉' }),
    dual: 'g 里出现 log(·)，并要求括号里 > 0（定义域约束，如 Aᵀν ≻ 0）',
  },
  {
    key: 'xlogx', label: 'x·log x + c·x', tex: 'x\\log x+c\\,x,\\quad x>0', dom: [0.001, 4], params: ['c'],
    f: (x, p) => x * Math.log(x) + p.c * x,
    inf: (p) => { const x = Math.exp(-1 - p.c); return { v: -x, x, why: '导数 log x + 1 + c = 0 得 x = e^(−1−c)，值 = −e^(−1−c)。对任何 c 都有限' } },
    dual: '永远有限，g 里出现 −e^(…)：熵类问题的对偶通常无约束',
  },
  {
    key: 'exp', label: 'eˣ + c·x', tex: 'e^{x}+c\\,x,\\quad x\\in\\mathbb R', dom: [-4, 4], params: ['c'],
    f: (x, p) => Math.exp(x) + p.c * x,
    inf: (p) => {
      if (p.c < -1e-9) { const x = Math.log(-p.c); return { v: -p.c + p.c * x, x, why: 'c 小于 0：导数 eˣ + c = 0 得 x = log(−c)，值 = c·log(−c) − c' } }
      if (Math.abs(p.c) < 1e-9) return { v: 0, why: 'c = 0：x → −∞ 时 eˣ → 0，inf = 0 但取不到' }
      return { v: -Infinity, why: 'c > 0：x → −∞ 时 c·x → −∞，eˣ → 0 拉不回来' }
    },
    dual: 'g 里出现 c·log(−c) − c，并要求 c ≤ 0',
  },
  {
    key: 'abs', label: 'λ|x| + c·x', tex: '\\lambda\\lvert x\\rvert+c\\,x,\\quad x\\in\\mathbb R', dom: [-4, 4], params: ['lam', 'c'],
    f: (x, p) => p.lam * Math.abs(x) + p.c * x,
    inf: (p) => (Math.abs(p.c) <= p.lam + 1e-9
      ? { v: 0, x: 0, why: '|c| ≤ λ：两侧斜率 λ ± c 都 ≥ 0，最小值在 x = 0，等于 0' }
      : { v: -Infinity, why: '|c| > λ：有一侧斜率为负，沿那一侧 → −∞' }),
    dual: '在 g 里变成约束 |c| ≤ λ（多维：‖c‖_* ≤ λ，对偶范数）',
  },
  {
    key: 'huber', label: '(x − a)² + λ|x|', tex: '(x-a)^2+\\lambda\\lvert x\\rvert,\\quad x\\in\\mathbb R', dom: [-4, 4], params: ['a0', 'lam'],
    f: (x, p) => (x - p.a0) ** 2 + p.lam * Math.abs(x),
    inf: (p) => {
      const x = sgn(p.a0) * Math.max(Math.abs(p.a0) - p.lam / 2, 0)
      const v = Math.abs(p.a0) <= p.lam / 2 ? p.a0 * p.a0 : p.lam * Math.abs(p.a0) - p.lam * p.lam / 4
      return { v, x, why: 'soft-thresholding：x = sign(a)·max(|a| − λ/2, 0)。|a| ≤ λ/2 时值 = a²，否则 = λ|a| − λ²/4' }
    },
    dual: '永远有限，g 是 Huber 形状（2024 Q5 的对偶函数）',
  },
]
const PARAM = {
  c: { label: 'c', min: -3, max: 3, step: 0.1 },
  a: { label: 'a', min: -1, max: 2, step: 0.1 },
  lam: { label: 'λ', min: 0, max: 3, step: 0.1 },
  a0: { label: 'a', min: -3, max: 3, step: 0.1 },
}

export function Ch33InfLab() {
  const [k, setK] = useState('lin')
  const [p, setP] = useState({ c: 1, a: 0.5, lam: 1.5, a0: 2 })
  const B = BLOCKS.find((b) => b.key === k)
  const r = B.inf(p)
  const finite = Number.isFinite(r.v)
  return (
    <Widget title="inf 工具箱实验室：每一块什么时候有限、最小值是多少" hint="选一种“积木”，拖动系数。黑线是这一块关于 x 的函数，橙点是最小点。试试：线性块把 c 拖到 0；x ≥ 0 的块把 c 从正拖到负；a·x² 把 a 拖成负数；λ|x| + c·x 让 |c| 超过 λ。观察 inf 什么时候突然变成 −∞：这条分界线就是对偶问题里的约束。">
      <Tabs tabs={BLOCKS.map((b) => ({ value: b.key, label: b.label }))} value={k} set={setK} />
      <div style={{ padding: '6px 0 2px' }}><M block>{`\\inf_x\\ \\ ${B.tex}`}</M></div>
      <Mafs viewBox={{ x: [-4, 4], y: [-4, 4] }} height={300} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfX y={(x) => clamp(B.f(x, p), -40, 40)} domain={B.dom} color={Theme.blue} weight={3} />
        {finite && r.x !== undefined && Math.abs(r.x) <= 4 && Math.abs(r.v) <= 4 && <Point x={r.x} y={r.v} color={Theme.orange} />}
      </Mafs>
      <div className="wrow">
        {B.params.map((name) => (
          <Slider key={name} label={PARAM[name].label} value={p[name]} set={(v) => setP({ ...p, [name]: Math.round(v * 10) / 10 })} min={PARAM[name].min} max={PARAM[name].max} step={PARAM[name].step} fmt={(v) => v.toFixed(1)} />
        ))}
      </div>
      <div className="wstat">
        <span className={`chip ${finite ? 'good' : 'bad'}`}>inf = {fmt(r.v)}</span>
        {finite && r.x !== undefined && <span className="chip info">最小点 x = {fmt(r.x)}</span>}
      </div>
      <div style={{ fontSize: 13.5, color: G2, marginTop: 6 }}>{r.why}</div>
      <div style={{ fontSize: 13.5, marginTop: 4 }}><b>在对偶里：</b>{B.dual}</div>
    </Widget>
  )
}

/* =====================================================================
   2. 题型识别练习：看到题目，先判断用哪一招
   ===================================================================== */
const TYPES = [
  '① LP：L 线性 → 系数为 0',
  '② 二次目标 + 线性约束 → 梯度为 0 代回',
  '③ 二次约束 / ±1 / 球面 → 矩阵半正定条件',
  '④ 可分的一元函数（熵、log、exp、绝对值）→ 逐分量求 inf',
  '⑤ 仿射约束 + 一般目标 → 共轭函数',
  '⑥ 矩阵 / 锥约束 → 矩阵乘子 Z ⪰ 0 或对偶锥',
  '⑦ 简单集合留在 inf 里 → 部分松弛',
  '⑧ 先重构（新变量、上图形式）再求对偶',
  '⑨ 可分目标 + 耦合约束 → 对偶分解',
]
const BANK = [
  { p: '\\min\\ c^Tx\\quad\\text{s.t. } Ax\\preceq b', ans: [0], key: 'L = (c + Aᵀλ)ᵀx − bᵀλ 关于 x 线性。系数为 0：Aᵀλ + c = 0。对偶：max −bᵀλ s.t. Aᵀλ + c = 0, λ ⪰ 0。' },
  { p: '\\min\\ \\tfrac12x^TPx+q^Tx\\quad\\text{s.t. } Ax=b\\quad(P\\succ0)', ans: [1], key: '令 ∇ₓL = Px + q + Aᵀν = 0，x = −P⁻¹(q + Aᵀν)，代回 g(ν) = −½(q + Aᵀν)ᵀP⁻¹(q + Aᵀν) − bᵀν，无约束。' },
  { p: '\\min\\ x^TWx\\quad\\text{s.t. } x_i\\in\\{-1,1\\}', ans: [2], key: '写成 xᵢ² = 1。L = xᵀ(W + diag ν)x − 1ᵀν，inf 有限 ⇔ W + diag ν ⪰ 0。对偶是 SDP。' },
  { p: '\\min\\ \\sum_i x_i\\log x_i\\quad\\text{s.t. } Ax\\preceq b,\\ \\mathbf 1^Tx=1', ans: [3, 4], key: '逐分量：xᵢ log xᵢ + cᵢxᵢ 的最小值是 −e^(−1−cᵢ)，cᵢ = aᵢᵀλ + ν。也可以直接套共轭 f*(y) = Σ e^(yᵢ−1)。两种做法结果一样。' },
  { p: '\\min\\ \\|x\\|\\quad\\text{s.t. } Ax=b', ans: [4], key: 'inf ‖x‖ + (Aᵀν)ᵀx = −f*(−Aᵀν)：范数的共轭是对偶范数球的指示函数。g(ν) = −bᵀν，要求 ‖Aᵀν‖_* ≤ 1。' },
  { p: '\\min\\ c^Tx\\quad\\text{s.t. } x_1F_1+\\dots+x_nF_n+G\\preceq0', ans: [5], key: 'LMI 配矩阵乘子 Z ⪰ 0，加 tr(Z(…))。L 对 x 线性：tr(FᵢZ) + cᵢ = 0。对偶：max tr(GZ) s.t. …, Z ⪰ 0。' },
  { p: '\\min\\ c^Tx\\quad\\text{s.t. } Ax=b,\\ -\\mathbf 1\\preceq x\\preceq\\mathbf 1', ans: [6, 0], key: '把盒子留在 inf 里：inf over box of (c + Aᵀν)ᵀx = −‖c + Aᵀν‖₁，对偶 max −bᵀν − ‖Aᵀν + c‖₁，无约束。全部松弛（当 LP 做）也对，得到带 λ₁, λ₂ 的 LP 对偶。' },
  { p: '\\min\\ \\|Ax-b\\|_1\\quad(\\text{无约束})', ans: [7], key: '无约束时直接求对偶 g = p*，没用。引入 y = Ax − b：对偶 max bᵀν s.t. Aᵀν = 0, ‖ν‖∞ ≤ 1。' },
  { p: '\\min\\ -\\log\\det X\\quad\\text{s.t. } \\operatorname{tr}(A_iX)\\le b_i,\\ X\\succ0', ans: [5], key: '合并成 −log det X + tr(WX)，W = Σλᵢ Aᵢ。W ≻ 0 时 inf = n + log det W，否则 −∞。' },
  { p: '\\min\\ \\|x-a\\|_2^2\\quad\\text{s.t. } \\|x\\|_1\\le c', ans: [3], key: 'L = Σ[(xᵢ − aᵢ)² + λ|xᵢ|] − λc 按分量可分，每一项 soft-thresholding。g 是 Huber 函数之和减 λc（2024 Q5）。' },
  { p: '\\min\\ \\max_i\\,(a_i^Tx+b_i)', ans: [7], key: '上图形式：min t s.t. aᵢᵀx + bᵢ ≤ t。对偶 max bᵀλ s.t. Aᵀλ = 0, 1ᵀλ = 1, λ ⪰ 0。' },
  { p: '\\min\\ x^TAx\\quad\\text{s.t. } x^Tx=1', ans: [2], key: 'L = xᵀ(A + νI)x − ν，A + νI ⪰ 0 时 g = −ν。对偶 max −ν s.t. A + νI ⪰ 0，d* = λ_min(A) = p*（非凸但强对偶）。' },
  { p: '\\min\\ f_1(x_1)+f_2(x_2)\\quad\\text{s.t. } h_1(x_1)+h_2(x_2)\\preceq0,\\ x_i\\in\\mathcal C_i', ans: [8, 6], key: '只松弛耦合约束：g(λ) = g₁(λ) + g₂(λ)，gᵢ(λ) = min over Cᵢ of fᵢ(xᵢ) + λᵀhᵢ(xᵢ)。每个子问题独立求解。' },
  { p: '\\min\\ -\\sum_i\\log x_i\\quad\\text{s.t. } Ax=b', ans: [3, 4], key: '逐分量 −log xᵢ + (Aᵀν)ᵢxᵢ：(Aᵀν)ᵢ > 0 时 = 1 + log(Aᵀν)ᵢ。g(ν) = −bᵀν + n + Σ log(Aᵀν)ᵢ，要求 Aᵀν ≻ 0（L12）。' },
  { p: '\\min\\ \\tfrac12x^TPx-q^Tx\\quad\\text{s.t. } x_i^2\\le1\\quad(P\\succ0)', ans: [2, 1], key: 'L = ½xᵀ(P + 2 diag λ)x − qᵀx − 1ᵀλ。P + 2 diag λ ≻ 0 永远成立，令梯度为 0：g(λ) = −½qᵀ(P + 2 diag λ)⁻¹q − 1ᵀλ（L14）。' },
  { p: '\\min\\ \\log\\textstyle\\sum_i e^{a_i^Tx+b_i}', ans: [7], key: '引入 y = Ax + b，log-sum-exp 的共轭是单纯形上的负熵：max bᵀν − Σνᵢ log νᵢ s.t. 1ᵀν = 1, ν ⪰ 0, Aᵀν = 0。' },
]

export function Ch33TypeQuiz() {
  const [order] = useState(() => BANK.map((_, i) => i).sort(() => Math.random() - 0.5))
  const [pos, setPos] = useState(0)
  const [pick, setPick] = useState(null)
  const [score, setScore] = useState({ right: 0, total: 0 })
  const item = BANK[order[pos % order.length]]
  const ok = pick !== null && item.ans.includes(pick)
  const choose = (i) => {
    if (pick !== null) return
    setPick(i)
    setScore({ right: score.right + (item.ans.includes(i) ? 1 : 0), total: score.total + 1 })
  }
  return (
    <Widget title="题型识别练习：先认出题型，再动笔" hint="考场上最费时间的是“不知道从哪下手”。每道题先只做一件事：选出第一步该用的招式。有的题两种做法都对，选哪个都算对。目标：连续 8 题全对，并能说出理由。">
      <div style={{ padding: '6px 0' }}><M block>{item.p}</M></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {TYPES.map((t, i) => {
          const isAns = item.ans.includes(i)
          let style = { textAlign: 'left' }
          if (pick !== null && isAns) style = { ...style, borderColor: '#34c759', background: 'rgba(52,199,89,0.10)' }
          if (pick === i && !isAns) style = { ...style, borderColor: '#ff3b30', background: 'rgba(255,59,48,0.08)' }
          return <button key={i} className="wbtn" style={style} onClick={() => choose(i)}>{t}</button>
        })}
      </div>
      {pick !== null && (
        <div style={{ marginTop: 10, fontSize: 14 }}>
          <span className={`chip ${ok ? 'good' : 'bad'}`}>{ok ? '对' : '再想想'}</span>
          <span style={{ marginLeft: 8 }}>{item.key}</span>
        </div>
      )}
      <div className="wrow">
        <button className="wbtn primary" onClick={() => { setPos(pos + 1); setPick(null) }}>下一题</button>
      </div>
      <div className="wstat"><span className="chip info">得分 {score.right} / {score.total}</span><span className="chip info">题库 {BANK.length} 题</span></div>
    </Widget>
  )
}

/* =====================================================================
   3. 对偶函数实验室：随机出题 → 逐步推 g → 画出 g 与 p*
   ===================================================================== */
const t1 = (k, v, first) => {
  if (k === 0) return ''
  const s = k < 0 ? '-' : first ? '' : '+'
  const a = Math.abs(k) === 1 ? '' : String(Math.abs(k))
  return `${s}${a}${v}`
}
const linTex = (c, vars) => {
  let out = ''; let first = true
  c.forEach((k, i) => { if (k !== 0) { out += t1(k, vars[i], first); first = false } })
  return out || '0'
}
const num = (k) => (k < 0 ? `(${k})` : String(k))
const ternaryMax = (f, lo, hi, it = 200) => {
  for (let i = 0; i < it; i++) { const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (f(m1) < f(m2)) lo = m1; else hi = m2 }
  const x = (lo + hi) / 2; return { x, v: f(x) }
}

const TEMPLATES = {
  qp: {
    label: '二次目标 + 一条线性不等式',
    gen: () => {
      let a; do { a = [ri(-2, 2), ri(-2, 2)] } while (a[0] === 0 && a[1] === 0)
      return { q: [ri(-3, 3), ri(-3, 3)], a, b: ri(-2, 2) }
    },
    mult: '\\lambda', nonneg: true,
    tex: (P) => `\\min\\ x_1^2+x_2^2${linTex(P.q, ['x_1', 'x_2']) === '0' ? '' : '+' + linTex(P.q, ['x_1', 'x_2'])}\\quad\\text{s.t. } ${linTex(P.a, ['x_1', 'x_2'])}\\le ${P.b}`.replace('++', '+').replace('+-', '-'),
    g: (P, l) => -((P.q[0] + l * P.a[0]) ** 2 + (P.q[1] + l * P.a[1]) ** 2) / 4 - l * P.b,
    steps: (P) => [
      { t: '① 约束写成 aᵀx − b ≤ 0，配 λ ≥ 0；写 Lagrangian 并把 x 的一次项合并', m: `L=x_1^2+x_2^2+(${P.q[0]}+${num(P.a[0])}\\lambda)x_1+(${P.q[1]}+${num(P.a[1])}\\lambda)x_2-${num(P.b)}\\lambda` },
      { t: '② L 是 x 的严格凸二次函数（工具箱：xᵀx + cᵀx 的最小值 = −¼‖c‖²），令梯度为 0', m: `x(\\lambda)=-\\tfrac12\\big(${P.q[0]}+${num(P.a[0])}\\lambda,\\ ${P.q[1]}+${num(P.a[1])}\\lambda\\big)` },
      { t: '③ 代回得到对偶函数（对所有 λ 有限，是开口向下的抛物线）', m: `g(\\lambda)=-\\tfrac14\\Big[(${P.q[0]}+${num(P.a[0])}\\lambda)^2+(${P.q[1]}+${num(P.a[1])}\\lambda)^2\\Big]-${num(P.b)}\\lambda` },
      { t: '④ 对偶问题：在 λ ≥ 0 上最大化（无约束最大点若为负，就截断到 0）', m: '\\max_{\\lambda\\ge0}\\ g(\\lambda)' },
    ],
    pstar: (P) => {
      const x0 = [-P.q[0] / 2, -P.q[1] / 2]
      const s = P.a[0] * x0[0] + P.a[1] * x0[1] - P.b
      let x = x0
      if (s > 0) { const aa = P.a[0] ** 2 + P.a[1] ** 2; x = [x0[0] - s * P.a[0] / aa, x0[1] - s * P.a[1] / aa] }
      return x[0] ** 2 + x[1] ** 2 + P.q[0] * x[0] + P.q[1] * x[1]
    },
    range: (P) => {
      const aa = P.a[0] ** 2 + P.a[1] ** 2, aq = P.a[0] * P.q[0] + P.a[1] * P.q[1]
      const ls = Math.max(0, -(P.b + aq / 2) / (aa / 2))
      return [0, Math.max(4, 1.6 * ls + 1)]
    },
  },
  ent: {
    label: '负熵目标 + 一条等式',
    gen: () => ({ a: [ri(1, 3), ri(1, 3)], b: ri(1, 4) }),
    mult: '\\nu', nonneg: false,
    tex: (P) => `\\min\\ x_1\\log x_1+x_2\\log x_2\\quad\\text{s.t. } ${linTex(P.a, ['x_1', 'x_2'])}=${P.b},\\ x\\succ0`,
    g: (P, n) => -Math.exp(-1 - n * P.a[0]) - Math.exp(-1 - n * P.a[1]) - n * P.b,
    steps: (P) => [
      { t: '① 等式配自由的 ν（无符号限制）', m: `L=\\big(x_1\\log x_1+${P.a[0]}\\nu\\,x_1\\big)+\\big(x_2\\log x_2+${P.a[1]}\\nu\\,x_2\\big)-${P.b}\\nu` },
      { t: '② 按分量可分。工具箱：x log x + c·x 的最小点 x = e^(−1−c)，最小值 −e^(−1−c)', m: `x_i(\\nu)=e^{-1-a_i\\nu}` },
      { t: '③ 代回：对所有 ν 都有限', m: `g(\\nu)=-e^{-1-${P.a[0]}\\nu}-e^{-1-${P.a[1]}\\nu}-${P.b}\\nu` },
      { t: '④ 对偶问题无约束（只有等式约束 ⇒ 通常无约束）', m: '\\max_{\\nu\\in\\mathbb R}\\ g(\\nu)' },
    ],
    pstar: (P) => {
      const hi = P.b / P.a[0]
      const f = (x1) => { const x2 = (P.b - P.a[0] * x1) / P.a[1]; return x1 * Math.log(x1) + x2 * Math.log(x2) }
      const r = ternaryMax((x) => -f(x), 1e-12, hi - 1e-12)
      return -r.v
    },
    range: (P) => { const r = ternaryMax((n) => TEMPLATES.ent.g(P, n), -10, 10); return [r.x - 3, r.x + 3] },
  },
  l1: {
    label: '投影到 ℓ₁ 球（2024 Q5 型）',
    gen: () => { let a; do { a = [ri(-3, 3), ri(-3, 3)] } while (a[0] === 0 && a[1] === 0); return { a, c: ri(1, 3) } },
    mult: '\\lambda', nonneg: true,
    tex: (P) => `\\min\\ (x_1-${num(P.a[0])})^2+(x_2-${num(P.a[1])})^2\\quad\\text{s.t. } \\lvert x_1\\rvert+\\lvert x_2\\rvert\\le ${P.c}`,
    g: (P, l) => P.a.reduce((s, a) => s + (Math.abs(a) <= l / 2 ? a * a : l * Math.abs(a) - l * l / 4), 0) - l * P.c,
    steps: (P) => [
      { t: '① 约束 ‖x‖₁ − c ≤ 0 配 λ ≥ 0，L 按分量可分', m: `L=\\sum_{i=1}^2\\Big[(x_i-a_i)^2+\\lambda\\lvert x_i\\rvert\\Big]-${P.c}\\lambda` },
      { t: '② 每个分量是 soft-thresholding（工具箱最后一行）', m: 'x_i(\\lambda)=\\operatorname{sign}(a_i)\\max\\big(\\lvert a_i\\rvert-\\tfrac{\\lambda}{2},0\\big)' },
      { t: '③ 最小值：|aᵢ| ≤ λ/2 时 = aᵢ²，否则 = λ|aᵢ| − λ²/4（Huber 函数）', m: `g(\\lambda)=h_\\lambda(${P.a[0]})+h_\\lambda(${P.a[1]})-${P.c}\\lambda,\\quad h_\\lambda(a)=\\begin{cases}a^2,&\\lvert a\\rvert\\le\\lambda/2\\\\\\lambda\\lvert a\\rvert-\\lambda^2/4,&\\text{otherwise}\\end{cases}` },
      { t: '④ 对偶问题', m: '\\max_{\\lambda\\ge0}\\ g(\\lambda)' },
    ],
    pstar: (P) => {
      const s = Math.abs(P.a[0]) + Math.abs(P.a[1])
      if (s <= P.c) return 0
      let lo = 0, hi = Math.max(Math.abs(P.a[0]), Math.abs(P.a[1]))
      for (let i = 0; i < 100; i++) { const t = (lo + hi) / 2; const n = P.a.reduce((u, a) => u + Math.max(Math.abs(a) - t, 0), 0); if (n > P.c) lo = t; else hi = t }
      const t = (lo + hi) / 2
      return P.a.reduce((u, a) => u + (a - sgn(a) * Math.max(Math.abs(a) - t, 0)) ** 2, 0)
    },
    range: (P) => [0, Math.max(4, 2 * Math.max(Math.abs(P.a[0]), Math.abs(P.a[1])) + 1)],
  },
  box: {
    label: '盒约束 LP（盒子留在 inf 里）',
    gen: () => {
      const a = [ri(1, 3), ri(1, 3) * (Math.random() < 0.5 ? -1 : 1)]
      const s = Math.abs(a[0]) + Math.abs(a[1])
      return { c: [ri(-3, 3), ri(-3, 3)], a, b: ri(-(s - 1), s - 1) }
    },
    mult: '\\nu', nonneg: false,
    tex: (P) => `\\min\\ ${linTex(P.c, ['x_1', 'x_2'])}\\quad\\text{s.t. } ${linTex(P.a, ['x_1', 'x_2'])}=${P.b},\\ -1\\le x_i\\le1`,
    g: (P, n) => -P.b * n - Math.abs(P.c[0] + n * P.a[0]) - Math.abs(P.c[1] + n * P.a[1]),
    steps: (P) => [
      { t: '① 盒子留在定义域里（不配乘子），只给等式配 ν', m: `L=(${P.c[0]}+${num(P.a[0])}\\nu)x_1+(${P.c[1]}+${num(P.a[1])}\\nu)x_2-${num(P.b)}\\nu` },
      { t: '② 在盒子上最小化线性函数：每个分量取 xᵢ = −sign(系数)，贡献 −|系数|', m: '\\inf_{-1\\le x_i\\le1}w_ix_i=-\\lvert w_i\\rvert' },
      { t: '③ 对偶函数（处处有限，分段线性、凹）', m: `g(\\nu)=-${num(P.b)}\\nu-\\lvert ${P.c[0]}+${num(P.a[0])}\\nu\\rvert-\\lvert ${P.c[1]}+${num(P.a[1])}\\nu\\rvert` },
      { t: '④ 对偶问题无约束（最大值在某个折点 −cᵢ/aᵢ 处取到）', m: '\\max_{\\nu\\in\\mathbb R}\\ g(\\nu)' },
    ],
    pstar: (P) => {
      // x2 = (b − a1 x1)/a2 ∈ [−1, 1]
      const e1 = (P.b - P.a[1]) / P.a[0], e2 = (P.b + P.a[1]) / P.a[0]
      const lo = Math.max(-1, Math.min(e1, e2)), hi = Math.min(1, Math.max(e1, e2))
      const f = (x1) => P.c[0] * x1 + P.c[1] * (P.b - P.a[0] * x1) / P.a[1]
      return Math.min(f(lo), f(hi))
    },
    range: (P) => { const bp = [-P.c[0] / P.a[0], -P.c[1] / P.a[1]]; return [Math.min(...bp) - 2.5, Math.max(...bp) + 2.5] },
  },
}

export function Ch33DualLab() {
  const [tk, setTk] = useState('qp')
  const T = TEMPLATES[tk]
  const [P, setP] = useState(() => T.gen())
  const [step, setStep] = useState(0)
  const [m, setM] = useState(0.5)
  const change = (k) => { setTk(k); setP(TEMPLATES[k].gen()); setStep(0); setM(TEMPLATES[k].nonneg ? 0.5 : 0) }
  const data = useMemo(() => {
    const [lo, hi] = T.range(P)
    const best = ternaryMax((v) => T.g(P, v), lo, hi)
    const ps = T.pstar(P)
    return { lo, hi, d: best.v, dx: best.x, ps }
  }, [tk, P])
  const mv = clamp(m, data.lo, data.hi)
  const gv = T.g(P, mv)
  const W = data.hi - data.lo
  const yTop = Math.max(data.d, data.ps) + 0.25 * W
  const yBot = yTop - 0.75 * W
  return (
    <Widget title="对偶函数实验室：随机出题 → 自己推 g → 看它是不是 p* 的下界" hint="先在纸上推出 g，再一步步展开核对。然后拖动乘子：橙点 g(·) 永远在绿色虚线 p* 下方（弱对偶），最高点（d*）碰到 p*（强对偶）。每类题都只有 1 个乘子，所以 g 能画成一条曲线。">
      <Tabs tabs={Object.entries(TEMPLATES).map(([k, v]) => ({ value: k, label: v.label }))} value={tk} set={change} />
      <div style={{ padding: '6px 0 2px' }}><M block>{T.tex(P)}</M></div>
      {T.steps(P).slice(0, step).map((s, i) => (
        <div key={i} style={{ borderTop: '1px solid var(--line)', padding: '8px 0' }}>
          <div style={{ fontSize: 13.5, color: G2 }}>{s.t}</div>
          <M block>{s.m}</M>
        </div>
      ))}
      <div className="wrow">
        <button className="wbtn primary" disabled={step >= 4} onClick={() => setStep(step + 1)}>{step >= 4 ? '已全部展开' : `展开第 ${step + 1} 步`}</button>
        <button className="wbtn" onClick={() => { setP(T.gen()); setStep(0) }}>换一题</button>
      </div>
      <Mafs viewBox={{ x: [data.lo, data.hi], y: [yBot, yTop] }} height={280} preserveAspectRatio="contain">
        <Coordinates.Cartesian subdivisions={2} />
        <Plot.OfX y={(v) => clamp(T.g(P, v), yBot - 50, yTop + 50)} domain={[data.lo, data.hi]} color={Theme.blue} weight={3} />
        <Plot.OfX y={() => data.ps} color={Theme.green} style="dashed" />
        <Point x={data.dx} y={data.d} color={Theme.green} />
        <Point x={mv} y={clamp(gv, yBot, yTop)} color={Theme.orange} />
      </Mafs>
      <div className="wrow">
        <Slider label={T.nonneg ? 'λ' : 'ν'} value={mv} set={setM} min={data.lo} max={data.hi} step={0.01} />
      </div>
      <div className="wstat">
        <span className={`chip ${gv <= data.ps + 1e-6 ? 'good' : 'bad'}`}>g = {fmt(gv)} ≤ p* = {fmt(data.ps)}</span>
        <span className="chip info">d* ≈ {fmt(data.d)}（在 {T.nonneg ? 'λ' : 'ν'} ≈ {fmt(data.dx)}）</span>
        <span className={`chip ${Math.abs(data.d - data.ps) < 1e-4 ? 'good' : 'bad'}`}>p* − d* ≈ {fmt(data.ps - data.d, 4)}</span>
      </div>
    </Widget>
  )
}
