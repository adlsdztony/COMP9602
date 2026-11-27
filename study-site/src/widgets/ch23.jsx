import { useEffect, useMemo, useState } from 'react'
import { Widget, Tabs, M } from '../components/index.jsx'

/* 颜色：只用中性灰 + 橙 / 红 / 绿（见 AUTHORING.md 视觉风格） */
const INK = '#1d1d1f'
const INK2 = '#636366'
const MUTE = '#aeaeb2'
const LINE = '#e5e5ea'
const ORANGE = '#ff9500'
const GREEN = '#34c759'
const RED = '#ff3b30'

/* 把含 $...$ 的字符串拆成文字 + 行内公式 */
function Mixed({ s }) {
  return s.split('$').map((seg, k) => (k % 2 ? <M key={k}>{seg}</M> : <span key={k}>{seg}</span>))
}

/* localStorage：读写都包 try/catch（隐私模式、禁用存储时静默失败） */
function loadJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}
function saveJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore */
  }
}

/* ======================================================================
   1. 考前倒计时：显示距离考试还有几天、今天按计划该复习什么
   ====================================================================== */
const EXAM = new Date('2026-12-15T09:30:00+08:00')
export const CH23_PLAN = [
  ['2026-11-27', '打印讲义 L1–L17；做进度清单自评；复习 L1–L2（凸集）'],
  ['2026-11-28', 'L3 凸函数：五种判凸方法 + 二次函数梯度/Hessian'],
  ['2026-11-29', 'L4–L5：凸问题定义、最优性条件、等价变换、LP、二分法'],
  ['2026-11-30', 'L6：ILP / QP / SOCP / GP / SDP 识别与转换；重做 A1'],
  ['2026-12-01', 'L7：Lagrangian、dual function、共轭；A3 Q1–Q2'],
  ['2026-12-02', 'L8：弱/强对偶、Slater、LP 对偶、灵敏度；重做 A2 Q1–Q3'],
  ['2026-12-03', 'L9：互补松弛、KKT 解题；A3 Q3 编程收尾'],
  ['2026-12-04', '提交 A3（23:59）；完成 SFTL 评教；L10 快速过一遍'],
  ['2026-12-05', 'L11–L12：GD、Newton（步长/decrement）、等式约束 Newton'],
  ['2026-12-06', 'L13：barrier、central path、m/t；L14 次梯度'],
  ['2026-12-07', 'L15 定位法 / 椭球法；L16 分解方法'],
  ['2026-12-08', 'L17 ADMM（三步更新、scaled form、consensus）'],
  ['2026-12-09', '模拟卷 A：限时 2 小时，闭眼不看解答'],
  ['2026-12-10', '订正模拟卷 A；薄弱讲回炉；开始在讲义上手写批注'],
  ['2026-12-11', '模拟卷 B：限时 2 小时'],
  ['2026-12-12', '订正模拟卷 B；重做 A2 Q4–Q5 与 A1 难题'],
  ['2026-12-13', '完成讲义批注；随机抽题刷到连对 10 题'],
  ['2026-12-14', '只看批注和错题；整理文具与讲义；早睡'],
  ['2026-12-15', '考试 09:30–11:30，Loke Yew Hall（Main Building）'],
]
function hkDateString(d) {
  // 以香港时间（UTC+8）计算“今天”
  const t = new Date(d.getTime() + 8 * 3600 * 1000)
  return t.toISOString().slice(0, 10)
}

export function Ch23Countdown() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60 * 1000)
    return () => clearInterval(id)
  }, [])
  const today = hkDateString(now)
  const ms = EXAM.getTime() - now.getTime()
  const days = Math.floor(ms / 86400000)
  const hours = Math.floor((ms % 86400000) / 3600000)
  const idx = CH23_PLAN.findIndex(([d]) => d === today)
  return (
    <Widget title="考前倒计时与今日任务" hint="按香港时间自动定位到今天的任务行（浅橙底）。已经过去的日子变灰。落后了不要慌：把跳过的那一行挪到第 12-10 或 12-12 的“订正日”。">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', margin: '4px 0 10px' }}>
        {ms > 0 ? (
          <>
            <span style={{ fontSize: 40, fontWeight: 600, color: INK, fontVariantNumeric: 'tabular-nums' }}>{days}</span>
            <span style={{ color: INK2 }}>天 {hours} 小时后开考（12 月 15 日 周二 09:30）</span>
          </>
        ) : (
          <span style={{ fontSize: 20, color: INK2 }}>考试已经开始或结束。祝顺利！</span>
        )}
      </div>
      <div style={{ border: `1px solid ${LINE}`, borderRadius: 10, overflow: 'hidden' }}>
        {CH23_PLAN.map(([d, task], i) => {
          const past = d < today
          const cur = i === idx
          return (
            <div key={d} style={{
              display: 'flex', gap: 12, padding: '6px 12px', fontSize: 14,
              borderTop: i ? `1px solid ${LINE}` : 'none',
              background: cur ? '#fff4e5' : 'transparent',
              color: past ? MUTE : INK,
            }}>
              <span style={{ width: 92, flexShrink: 0, fontVariantNumeric: 'tabular-nums', color: cur ? ORANGE : past ? MUTE : INK2, fontWeight: cur ? 600 : 400 }}>{d.slice(5)}{cur ? ' 今天' : ''}</span>
              <span style={{ textDecoration: past ? 'line-through' : 'none' }}>{task}</span>
            </div>
          )
        })}
      </div>
      <div className="wstat">
        <span className="chip info">今天 {today}</span>
        {idx >= 0 ? <span className="chip good">今日任务：第 {idx + 1} / {CH23_PLAN.length} 天</span> : <span className="chip info">今天不在计划区间内</span>}
      </div>
    </Widget>
  )
}

/* ======================================================================
   2. 复习进度清单（localStorage 保存）
   ====================================================================== */
const CHECK = [
  { id: 'L1', t: 'L1 课程导论', slug: 'intro', items: ['能写出优化问题的标准形式（目标、不等式、等式）', '说清“凸规划”要求哪些函数凸', '会把文字描述拆成变量 / 目标 / 约束'] },
  { id: 'L2', t: 'L2 凸集', slug: 'convex-sets', items: ['用定义（两点 + θ∈[0,1]）证明集合凸', '会用“交集 / 仿射映射”证明凸', '会找两点 + 中点的反例证明不凸', '凸包是包含 S 的最小凸集（会证）', '超平面、半空间、球、椭球、范数锥、PSD 锥的定义', '广义不等式 X ⪯ Y 的含义（Y − X 半正定）'] },
  { id: 'L3', t: 'L3 凸函数', slug: 'convex-functions', items: ['Jensen 定义 + 定义域必须凸', '一阶条件、二阶条件（Hessian ⪰ 0）', '背熟二次函数的梯度与 Hessian、AᵀA ⪰ 0', '保凸运算：非负加权和、仿射复合、逐点 max/sup、部分最小化', '标量复合规则（会由 f″ 推）', '共轭函数的定义与 1–2 个例子', '拟凸、log-concave 的定义'] },
  { id: 'L4', t: 'L4 凸问题', slug: 'convex-problems', items: ['等式约束必须是仿射的', '局部最优即全局最优（会证）', '可微凸目标的最优性条件 ∇f(x)ᵀ(y − x) ≥ 0', '等价变换：引入松弛变量、epigraph 形式、消去等式'] },
  { id: 'L5', t: 'L5 拟凸问题与 LP', slug: 'lp', items: ['拟凸问题的二分法（凸可行性问题）', 'LP 的标准形式 / 不等式形式', 'Chebyshev center 的 LP 建模', '分段线性函数最小化 → LP'] },
  { id: 'L6', t: 'L6 问题家族', slug: 'problem-zoo', items: ['ILP 建模（顶点覆盖、匹配），LP 松弛', 'QP / QCQP / SOCP 的标准形式', '鲁棒 LP → SOCP（有限个约束）', 'GP：单项式 / 正项式，取对数变凸', 'SDP / LMI 形式', 'Pareto 最优与加权和标量化'] },
  { id: 'L7', t: 'L7 对偶 I', slug: 'duality-1', items: ['写 Lagrangian：每个约束一个乘子', 'dual function g = inf L，总是凹的', '下界性质 g(λ, ν) ≤ p*（λ ⪰ 0）', '推导标准 LP、仅等式约束问题的对偶', '用共轭函数表示 dual function'] },
  { id: 'L8', t: 'L8 对偶 II', slug: 'duality-2', items: ['写出对偶问题（含隐式约束）', '弱对偶、强对偶、对偶间隙', 'Slater 条件（仿射不等式只需可行）', 'LP 强对偶与 primal/dual 状态表', '灵敏度：λ* 是约束的“价格”', '鞍点 / 零和博弈解释（了解）'] },
  { id: 'L9', t: 'L9 对偶 III', slug: 'duality-3', items: ['互补松弛 λᵢ* fᵢ(x*) = 0', 'KKT 四组条件', '凸 + 强对偶时 KKT 充要', '用 KKT 分情况解析求解', 'water-filling 例子'] },
  { id: 'L10', t: 'L10 对偶 IV', slug: 'duality-4', items: ['KKT 里“推导中产生的约束”不算 dual 约束', '问题重构后再求对偶（引入新变量）', '部分 Lagrangian 松弛', '广义不等式约束的对偶、SDP 对偶'] },
  { id: 'L11', t: 'L11 无约束优化', slug: 'unconstrained', items: ['下降法框架 + backtracking 线搜索', '梯度下降：会手算一步（精确线搜索）', '强凸与条件数对 GD 的影响', 'Newton 步 Δx = −∇²f⁻¹∇f、Newton decrement', 'Newton 的二次收敛与仿射不变性'] },
  { id: 'L12', t: 'L12 等式约束优化', slug: 'equality', items: ['等式约束问题的 KKT 线性方程组', '消元法 / 对偶法', '可行起点 Newton：KKT 系统求 Δx', '不可行起点 Newton 的残差'] },
  { id: 'L13', t: 'L13 内点法', slug: 'interior-point', items: ['log barrier φ(x) = −Σ log(−fᵢ(x))', 'central path x*(t) 与对偶点 λᵢ = −1/(t fᵢ)', 'duality gap = m/t，停止准则', 'barrier method 的外/内层循环', 'Phase I 找严格可行点'] },
  { id: 'L14', t: 'L14 次梯度法', slug: 'subgradient', items: ['次梯度、次微分的定义与计算（|x|、max）', '最优性 0 ∈ ∂f(x*)', '次梯度法不是下降法，记 f_best', '四种步长规则与收敛结论', '投影次梯度、对偶次梯度（对 −g 做）'] },
  { id: 'L15', t: 'L15 定位法', slug: 'localization', items: ['cutting-plane oracle：中性 cut / 深 cut', '二分法是一维定位法', '椭球法的 x⁺、P⁺ 更新公式', '体积每步至少缩小 e^(−1/(2n))'] },
  { id: 'L16', t: 'L16 分解方法', slug: 'decomposition', items: ['复杂变量 vs 复杂约束', '原始分解：主问题更新耦合变量', '对偶分解：价格 λ 更新 (λ + α·h)₊', '速率控制（NUM）：价格解释、可行化'] },
  { id: 'L17', t: 'L17 ADMM', slug: 'admm', items: ['对偶上升、对偶分解、乘子法的关系', '增广 Lagrangian L_ρ', 'ADMM 三步更新（x、z、y）', 'scaled form（u = y/ρ）', 'consensus ADMM（求平均）'] },
]
const KEY = 'comp9602.ch23.checklist.v1'

export function Ch23Checklist() {
  const [done, setDone] = useState(() => loadJSON(KEY, {}))
  const [onlyTodo, setOnlyTodo] = useState(false)
  useEffect(() => { saveJSON(KEY, done) }, [done])
  const total = CHECK.reduce((s, g) => s + g.items.length, 0)
  const nDone = CHECK.reduce((s, g) => s + g.items.filter((_, i) => done[`${g.id}.${i}`]).length, 0)
  const toggle = (k) => setDone((d) => { const n = { ...d }; if (n[k]) delete n[k]; else n[k] = 1; return n })
  const reset = () => { if (window.confirm('清空全部勾选？')) setDone({}) }
  const pct = Math.round((100 * nDone) / total)
  return (
    <Widget title="复习进度清单（按讲）" hint="能闭卷讲清楚 / 写出来才打勾。勾选保存在本浏览器（localStorage），换设备不会同步。勾完一讲，进度条变绿。">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: '1 1 220px', height: 8, background: LINE, borderRadius: 99, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: pct === 100 ? GREEN : ORANGE, transition: 'width .2s' }} />
        </div>
        <span style={{ fontVariantNumeric: 'tabular-nums', color: INK2 }}>{nDone} / {total}（{pct}%）</span>
        <button className={`wbtn ${onlyTodo ? 'primary' : ''}`} onClick={() => setOnlyTodo(!onlyTodo)}>{onlyTodo ? '显示全部' : '只看未完成'}</button>
        <button className="wbtn" onClick={reset}>重置</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 12, marginTop: 14 }}>
        {CHECK.map((g) => {
          const k = g.items.filter((_, i) => done[`${g.id}.${i}`]).length
          const full = k === g.items.length
          const items = g.items.map((it, i) => ({ it, i })).filter(({ i }) => !onlyTodo || !done[`${g.id}.${i}`])
          if (onlyTodo && items.length === 0) return null
          return (
            <div key={g.id} style={{ border: `1px solid ${LINE}`, borderRadius: 10, padding: '10px 12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <a href={`#/c/${g.slug}`} style={{ fontWeight: 600, color: INK, textDecoration: 'none' }}>{g.t}</a>
                <span style={{ fontSize: 12.5, color: full ? GREEN : INK2, fontVariantNumeric: 'tabular-nums' }}>{k}/{g.items.length}</span>
              </div>
              <div style={{ height: 3, background: LINE, borderRadius: 99, marginBottom: 8 }}>
                <div style={{ width: `${(100 * k) / g.items.length}%`, height: '100%', background: full ? GREEN : ORANGE, borderRadius: 99 }} />
              </div>
              {items.map(({ it, i }) => {
                const key = `${g.id}.${i}`
                return (
                  <label key={key} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14, padding: '3px 0', cursor: 'pointer', color: done[key] ? INK2 : INK }}>
                    <input type="checkbox" checked={!!done[key]} onChange={() => toggle(key)} style={{ marginTop: 4, accentColor: INK }} />
                    <span style={{ textDecoration: done[key] ? 'line-through' : 'none' }}>{it}</span>
                  </label>
                )
              })}
            </div>
          )
        })}
      </div>
      <div className="wstat">
        {CHECK.filter((g) => g.items.every((_, i) => done[`${g.id}.${i}`])).length > 0 && (
          <span className="chip good">已完成 {CHECK.filter((g) => g.items.every((_, i) => done[`${g.id}.${i}`])).length} 讲</span>
        )}
        <span className={`chip ${pct >= 80 ? 'good' : 'info'}`}>{pct >= 80 ? '可以开始限时做模拟卷' : '建议进度过 80% 再做模拟卷'}</span>
      </div>
    </Widget>
  )
}

/* ======================================================================
   3. 随机抽题小测
   ====================================================================== */
const DRILL = [
  // 凸集
  { c: 'set', q: '集合 $\\{x:\\ \\|x-a\\|_2\\le\\|x-b\\|_2\\}$（$a\\ne b$）是什么？', o: ['半空间（凸）', '球（凸）', '不凸', '仿射集'], a: 0, e: '两边平方展开，二次项 $x^Tx$ 抵消，得到 $2(b-a)^Tx\\le b^Tb-a^Ta$，是半空间。' },
  { c: 'set', q: '两个凸集的并集一定凸吗？', o: ['一定凸', '不一定', '一定不凸', '只有有界时凸'], a: 1, e: '反例：$\\{0\\}\\cup\\{1\\}$ 不含中点 $1/2$。交集保凸，并集不保凸。' },
  { c: 'set', q: '$\\{x\\in\\mathbb R^2: x_1x_2\\ge1\\}$ 是凸集吗？', o: ['是', '不是', '取决于范数'], a: 1, e: '$(1,1)$ 与 $(-1,-1)$ 都在集合里，中点 $(0,0)$ 不在。限制在 $x\\succ0$ 时才是凸的。' },
  { c: 'set', q: '解集 $\\{x:\\ x_1A_1+\\dots+x_kA_k\\preceq B\\}$（$A_i,B$ 对称）为什么是凸的？', o: ['是仿射映射下 PSD 锥的原像', '因为 $A_i$ 都正定', '它不是凸的', '因为它有界'], a: 0, e: '$x\\mapsto B-\\sum x_iA_i$ 是仿射映射，集合是 $\\mathbb S^n_+$ 在它下的原像，凸。' },
  { c: 'set', q: '凸包 $\\operatorname{conv}S$ 的“最小性”是指？', o: ['包含 $S$ 的任意凸集都包含 $\\operatorname{conv}S$', '$\\operatorname{conv}S$ 的体积最小', '$\\operatorname{conv}S\\subseteq S$', '$\\operatorname{conv}S$ 有界'], a: 0, e: '凸集包含其点的所有凸组合，所以包含 $S$ 的凸集必然包含 $\\operatorname{conv}S$（教授说这题考过）。' },
  // 凸函数
  { c: 'func', q: '$f(x)=\\tfrac12x^TPx+q^Tx+r$ 的 Hessian 是？（$P$ 对称）', o: ['$P$', '$2P$', '$P+q$', '$\\tfrac12P$'], a: 0, e: '$\\nabla f=Px+q$，$\\nabla^2f=P$。凸 $\\iff P\\succeq0$。' },
  { c: 'func', q: '$f(x_1,x_2)=x_1x_2$ 在 $\\mathbb R^2_{++}$ 上？', o: ['凸', '凹', '既不凸也不凹', '仿射'], a: 2, e: 'Hessian $\\begin{pmatrix}0&1\\\\1&0\\end{pmatrix}$ 的特征值 $\\pm1$，不定。' },
  { c: 'func', q: '$-\\log(1-x^2)$ 在 $(-1,1)$ 上？', o: ['凸', '凹', '都不是'], a: 0, e: '外层 $-\\log u$ 凸且递减，内层 $1-x^2$ 凹，复合为凸；也可直接算 $f\'\'=\\frac{2+2x^2}{(1-x^2)^2}>0$。' },
  { c: 'func', q: '凸函数的逐点最小 $\\min\\{f_1,f_2\\}$ 一定凸吗？', o: ['一定', '不一定'], a: 1, e: '例 $\\min\\{x^2,(x-2)^2\\}$ 有两个谷。逐点 max / sup 才保凸。' },
  { c: 'func', q: '$\\inf_{y\\in C}f(x,y)$ 保持凸性需要什么？', o: ['$f$ 对 $(x,y)$ 联合凸，$C$ 凸', '$f$ 对 $x$ 凸即可', '$C$ 有界', '$f$ 可微'], a: 0, e: '部分最小化要“联合凸 + 凸集”，与逐点 sup 只需对每个 $y$ 凸不同。' },
  // 对偶
  { c: 'dual', q: '对偶函数 $g(\\lambda,\\nu)$ 一定是？', o: ['凹函数', '凸函数', '线性函数', '可微函数'], a: 0, e: '它是 $(\\lambda,\\nu)$ 的仿射函数族的逐点 inf，所以永远凹（原问题凸不凸都一样）。' },
  { c: 'dual', q: '只有等式约束 $Ax=b$ 的问题，它的对偶问题通常？', o: ['无约束（除隐式定义域外）', '必有 $\\nu\\succeq0$', '是 SDP', '不存在'], a: 0, e: '$\\nu$ 没有符号约束；教授 (10-13 00:11:09) 说这种对偶“很可能是无约束的”。' },
  { c: 'dual', q: '$\\min x$ s.t. $x^2\\le0$：Slater 条件？', o: ['不满足；强对偶仍成立但对偶最优不可达', '满足', '不满足，存在正对偶间隙'], a: 0, e: '$p^*=0$；$g(\\lambda)=-1/(4\\lambda)$，$\\sup=0$ 但取不到。Slater 只是充分条件。' },
  { c: 'dual', q: 'LP 的强对偶成立的条件是？', o: ['只要 primal 或 dual 之一可行', '必须满足严格可行', '必须有界', '永远不成立'], a: 0, e: '教授 (10-08 00:11:23)：LP 自然满足约束规范，primal 与 dual 之一可行时 $p^*=d^*$（两者都不可行除外）。' },
  { c: 'dual', q: '约束 $f_1(x)\\le u$ 放松 $u>0$ 一点，$\\lambda_1^*=4$，最优值约变化？', o: ['$-4u$', '$+4u$', '$-u/4$', '不变'], a: 0, e: '局部灵敏度 $\\partial p^*/\\partial u=-\\lambda^*$：放松约束，最优值下降 $\\lambda^*u$。' },
  // KKT
  { c: 'kkt', q: 'KKT 四组条件中，教授说解题时最常用的是？', o: ['stationarity：$\\nabla_xL=0$', 'primal feasibility', '$\\lambda\\succeq0$', '互补松弛'], a: 0, e: '10-20 00:06:44：第四组（梯度为零）“often the most important one”。' },
  { c: 'kkt', q: '$\\min (x-3)^2$ s.t. $x\\le1$ 的 $\\lambda^*$？', o: ['4', '2', '0', '−4'], a: 0, e: '$2(x-3)+\\lambda=0$，$x=1$ 时 $\\lambda=4\\ge0$；$\\lambda=0$ 时 $x=3$ 不可行。' },
  { c: 'kkt', q: '若 $f_i(x^*)<0$（约束不紧），互补松弛给出？', o: ['$\\lambda_i^*=0$', '$\\lambda_i^*>0$', '$\\lambda_i^*$ 任意', '$x^*$ 不最优'], a: 0, e: '$\\lambda_i^*f_i(x^*)=0$，因子 $f_i<0$，只能 $\\lambda_i^*=0$。' },
  { c: 'kkt', q: '凸问题中 KKT 是最优的充要条件，需要额外假设？', o: ['可微 + 强对偶（如 Slater）', '严格凸', '有界可行域', '不需要任何假设'], a: 0, e: '10-13 01:34–01:35：可微凸问题且强对偶成立时 KKT 充要。' },
  // 算法
  { c: 'alg', q: 'Newton decrement 的平方 $\\lambda(x)^2$ 等于？', o: ['$\\nabla f^T\\nabla^2f^{-1}\\nabla f$', '$\\|\\nabla f\\|_2^2$', '$\\nabla f^T\\nabla^2f\\,\\nabla f$', '$f(x)-p^*$'], a: 0, e: '$\\lambda^2/2$ 估计 $f(x)-p^*$；停止准则 $\\lambda^2/2\\le\\epsilon$。' },
  { c: 'alg', q: 'barrier method 中心路径上的对偶间隙？', o: ['$m/t$', '$1/t$', '$t/m$', '0'], a: 0, e: '对偶点 $\\lambda_i=-1/(tf_i(x^*(t)))$ 给出 $f_0-g=m/t$。' },
  { c: 'alg', q: '次梯度法每一步都让 $f$ 下降吗？', o: ['不一定，所以记录 $f_{\\text{best}}$', '一定下降', '只在常数步长下下降'], a: 0, e: '次梯度方向不一定是下降方向（如 $|x_1|+2|x_2|$ 在 $x_2=0$ 处）。' },
  { c: 'alg', q: 'ADMM（scaled form）的对偶更新是？', o: ['$u^{k+1}=u^k+Ax^{k+1}+Bz^{k+1}-c$', '$u^{k+1}=u^k-\\rho\\nabla f$', '$u^{k+1}=(u^k)_+$', '$u^{k+1}=z^{k+1}$'], a: 0, e: '$u=y/\\rho$，残差直接累加，不再出现 $\\rho$。' },
  { c: 'alg', q: '椭球法每步体积至少缩小为原来的？', o: ['$e^{-1/(2n)}$ 倍', '$1/2$', '$1/n$', '$e^{-n}$'], a: 0, e: '$\\operatorname{vol}(\\mathcal E^+)/\\operatorname{vol}(\\mathcal E)\\le e^{-1/(2n)}$，维数越高越慢。' },
  { c: 'alg', q: '对偶分解中，耦合约束 $h_1(x_1)+h_2(x_2)\\preceq0$ 的价格怎么更新？', o: ['$\\lambda:=(\\lambda+\\alpha(h_1+h_2))_+$', '$\\lambda:=\\lambda-\\alpha(h_1+h_2)$', '$\\lambda:=0$', '$\\lambda:=h_1h_2$'], a: 0, e: '超用资源（$h\\succ0$）就涨价，再投影回 $\\lambda\\succeq0$。' },
  // 建模
  { c: 'model', q: '“最小化最远距离 $\\max_j\\|x-c_j\\|_2$” 引入 $t$ 后是哪类问题？', o: ['SOCP', 'LP', 'GP', '非凸'], a: 0, e: '$\\min t$ s.t. $\\|x-c_j\\|_2\\le t$：每个约束是二阶锥约束。' },
  { c: 'model', q: '$\\min\\lambda_{\\max}(A_0+\\sum_ix_iA_i)$ 可以写成？', o: ['SDP：$\\min t$ s.t. $A_0+\\sum x_iA_i\\preceq tI$', 'LP', 'QP', '不能写成凸问题'], a: 0, e: '$\\lambda_{\\max}(X)\\le t\\iff X\\preceq tI$，是 LMI。' },
  { c: 'model', q: '建模时“每个客户只能被一个仓库服务”应写成？', o: ['$\\sum_iz_{ij}=1,\\ z_{ij}\\in\\{0,1\\}$', '$\\sum_jz_{ij}=1$', '$z_{ij}\\le1$', '$\\prod_iz_{ij}=1$'], a: 0, e: '对每个客户 $j$，所有仓库 $i$ 的指派变量之和为 1。' },
]
const CATS = [
  { value: 'all', label: '全部' },
  { value: 'set', label: '凸集' },
  { value: 'func', label: '凸函数' },
  { value: 'dual', label: '对偶' },
  { value: 'kkt', label: 'KKT' },
  { value: 'alg', label: '算法' },
  { value: 'model', label: '建模' },
]

export function Ch23Drill() {
  const [cat, setCat] = useState('all')
  const pool = useMemo(() => DRILL.map((d, i) => ({ ...d, i })).filter((d) => cat === 'all' || d.c === cat), [cat])
  const [cur, setCur] = useState(() => Math.floor(Math.random() * DRILL.length))
  const [pick, setPick] = useState(null)
  const [score, setScore] = useState({ ok: 0, n: 0, streak: 0 })
  const q = DRILL[cur]
  const next = (list = pool) => {
    let j = cur
    if (list.length > 1) while (j === cur) j = list[Math.floor(Math.random() * list.length)].i
    else j = list[0].i
    setCur(j); setPick(null)
  }
  const changeCat = (c) => {
    setCat(c)
    const list = DRILL.map((d, i) => ({ ...d, i })).filter((d) => c === 'all' || d.c === c)
    setCur(list[Math.floor(Math.random() * list.length)].i); setPick(null)
  }
  const choose = (k) => {
    if (pick !== null) return
    setPick(k)
    const ok = k === q.a
    setScore((s) => ({ ok: s.ok + (ok ? 1 : 0), n: s.n + 1, streak: ok ? s.streak + 1 : 0 }))
  }
  return (
    <Widget title="随机抽题小测" hint="选一个题型反复抽，先自己想 10 秒再点。目标：每个题型连对 5 题。答错时读解释，并回到对应章节。">
      <Tabs tabs={CATS} value={cat} set={changeCat} />
      <div style={{ fontSize: 16, margin: '12px 0', lineHeight: 1.7 }}><Mixed s={q.q} /></div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {q.o.map((o, k) => {
          const st = pick === null ? null : k === q.a ? 'right' : k === pick ? 'wrong' : 'dim'
          return (
            <button key={k} onClick={() => choose(k)} style={{
              textAlign: 'left', padding: '8px 12px', borderRadius: 10, fontSize: 14.5,
              border: `1px solid ${st === 'right' ? GREEN : st === 'wrong' ? RED : LINE}`,
              background: st === 'right' ? '#e8f8ec' : st === 'wrong' ? '#ffeceb' : 'transparent',
              color: st === 'dim' ? MUTE : INK, cursor: pick === null ? 'pointer' : 'default',
            }}>
              <span style={{ color: INK2, marginRight: 8 }}>{String.fromCharCode(65 + k)}</span><Mixed s={o} />
            </button>
          )
        })}
      </div>
      {pick !== null && (
        <div style={{ marginTop: 10, fontSize: 14.5, color: pick === q.a ? GREEN : RED }}>
          {pick === q.a ? '正确。' : '不对。'}<span style={{ color: INK }}> <Mixed s={q.e} /></span>
        </div>
      )}
      <div className="wrow">
        <button className="wbtn primary" onClick={() => next()}>下一题</button>
      </div>
      <div className="wstat">
        <span className="chip info">题库 {pool.length} 题</span>
        <span className="chip info">已答 {score.n}</span>
        <span className={`chip ${score.n && score.ok === score.n ? 'good' : 'info'}`}>答对 {score.ok}</span>
        <span className={`chip ${score.streak >= 5 ? 'good' : 'info'}`}>连对 {score.streak}</span>
      </div>
    </Widget>
  )
}
