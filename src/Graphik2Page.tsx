import { useEffect } from 'react'
import './App.css'
import './Graphik2.css'

type Point = {
  x: number
  y: number
}

type LoopLabel = {
  label: string
  x: number
  y: number
  textClassName: string
}

const width = 920
const height = 440
const centerX = 460
const centerY = 236
const ringRadius = 132

const labels: LoopLabel[] = [
  { label: 'Idee', x: centerX, y: 58, textClassName: 'gt-label gt-label-cap' },
  { label: 'Produkt', x: 632, y: 352, textClassName: 'gt-label gt-label-muted gt-label-right' },
  { label: 'Daten', x: 288, y: 352, textClassName: 'gt-label gt-label-muted gt-label-left' },
]

const ringStepLabels: LoopLabel[] = [
  { label: 'LERNEN', x: 304, y: 180, textClassName: 'gt-ring-label gt-ring-label-left' },
  { label: 'BAUEN', x: 614, y: 180, textClassName: 'gt-ring-label gt-ring-label-right' },
  { label: 'MESSEN', x: centerX, y: 418, textClassName: 'gt-ring-label gt-ring-label-bottom' },
]

function polarPoint(radius: number, angle: number): Point {
  const radians = (angle * Math.PI) / 180
  return {
    x: centerX + radius * Math.cos(radians),
    y: centerY + radius * Math.sin(radians),
  }
}

function describeArc(radius: number, startAngle: number, endAngle: number) {
  const start = polarPoint(radius, startAngle)
  const end = polarPoint(radius, endAngle)
  const normalizedDelta = ((endAngle - startAngle) % 360 + 360) % 360
  const largeArcFlag = normalizedDelta > 180 ? 1 : 0

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`
}

export default function Graphik2Page() {
  useEffect(() => {
    document.body.classList.add('gt-white-bg')
    return () => {
      document.body.classList.remove('gt-white-bg')
    }
  }, [])

  return (
    <main className="app-shell gt-page">
      <section className="chart-grid">
        <article className="chart-card compare-card gt-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Build-Measure-Learn-Zyklus</h2>
              <p>K2: Schematische Darstellung des iterativen Lernzyklus nach dem Lean-Startup-Ansatz</p>
            </div>
          </div>

          <div className="chart-wrap gt-chart-wrap">
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Build Measure Learn Loop diagram with idea, build, product, measure, data and learn stages">
              {labels.map((item) => (
                <text key={item.label} x={item.x} y={item.y} className={item.textClassName}>
                  {item.label}
                </text>
              ))}

              <path d={describeArc(ringRadius, 150, 270)} className="gt-loop gt-loop-learn" />
              <path d={describeArc(ringRadius, 270, 390)} className="gt-loop gt-loop-measure" />
              <path d={describeArc(ringRadius, 390, 510)} className="gt-loop gt-loop-build" />

              <circle cx={centerX} cy={centerY} r="86" className="gt-core" />

              {ringStepLabels.map((item) => (
                <text key={item.label} x={item.x} y={item.y} className={item.textClassName}>
                  {item.label}
                </text>
              ))}

              <text x={centerX} y="208" className="gt-core-line">
                Iterativer
              </text>
              <text x={centerX} y="240" className="gt-core-line">
                Lern-
              </text>
              <text x={centerX} y="272" className="gt-core-line">
                zyklus
              </text>
            </svg>
          </div>
        </article>
      </section>
    </main>
  )
}