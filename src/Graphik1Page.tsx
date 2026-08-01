import { useEffect, useRef } from 'react'
import './App.css'
import './Graphik1.css'

type Point = {
  x: number
  y: number
}

const xTicks = [0, 500, 1000, 1500, 2000, 2500]
const yTicks = [0, 20, 40, 60, 80, 100, 120, 140]

const data: Point[] = [
  { x: 1, y: 140 },
  { x: 20, y: 92 },
  { x: 55, y: 82 },
  { x: 90, y: 72 },
  { x: 140, y: 66 },
  { x: 190, y: 58 },
  { x: 240, y: 52 },
  { x: 290, y: 42 },
  { x: 340, y: 34 },
  { x: 420, y: 26 },
  { x: 520, y: 22 },
  { x: 700, y: 18 },
  { x: 900, y: 16 },
  { x: 1200, y: 14.5 },
  { x: 1500, y: 13.2 },
  { x: 1800, y: 12.2 },
  { x: 2100, y: 11.4 },
  { x: 2400, y: 10.8 },
  { x: 2500, y: 10.5 },
]

export default function Graphik1Page() {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const width = 920
  const height = 440
  const margin = { top: 22, right: 78, bottom: 70, left: 96 }

  const xMin = 0
  const xMax = 2500
  const yMin = 0
  const yMax = 140

  const plotWidth = width - margin.left - margin.right
  const plotHeight = height - margin.top - margin.bottom

  const scaleX = (value: number) => margin.left + ((value - xMin) / (xMax - xMin)) * plotWidth
  const scaleY = (value: number) => margin.top + plotHeight - ((value - yMin) / (yMax - yMin)) * plotHeight

  const curve = data.map((point) => `${scaleX(point.x)},${scaleY(point.y)}`).join(' ')

  useEffect(() => {
    document.body.classList.add('pl-white-bg')
    return () => {
      document.body.classList.remove('pl-white-bg')
    }
  }, [])

  return (
    <main className="app-shell pl-page">
      <section className="chart-grid">
        <article className="chart-card compare-card pl-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Power-Law-Verteilung</h2>
              <p>K1: Häufigkeit von Startups gegen Unternehmensbewertung (€ Mio.)</p>
            </div>
          </div>

          <div className="chart-wrap pl-chart-wrap">
            <svg ref={svgRef} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Power law chart for startup valuation outcomes">
              <rect x={margin.left} y={margin.top} width={plotWidth} height={plotHeight} rx="16" className="plot-area" />

              {yTicks.slice(1, -1).map((tick) => (
                <line
                  key={`grid-${tick}`}
                  x1={margin.left}
                  y1={scaleY(tick)}
                  x2={width - margin.right}
                  y2={scaleY(tick)}
                  className="grid-line"
                />
              ))}

              <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} className="axis-line" />
              <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} className="axis-line" />

              <polyline points={curve} className="pl-curve" />

              {xTicks.map((tick) => (
                <g key={`x-${tick}`}>
                  <line x1={scaleX(tick)} y1={height - margin.bottom} x2={scaleX(tick)} y2={height - margin.bottom + 8} className="tick-mark" />
                  <text x={scaleX(tick)} y={height - margin.bottom + 28} className="axis-tick center">
                    {tick}
                  </text>
                </g>
              ))}

              {yTicks.map((tick) => (
                <g key={`y-${tick}`}>
                  <line x1={margin.left - 8} y1={scaleY(tick)} x2={margin.left} y2={scaleY(tick)} className="tick-mark" />
                  <text x={margin.left - 14} y={scaleY(tick) + 4} className="axis-tick y-tick-label">
                    {tick}
                  </text>
                </g>
              ))}

              <text x={width / 2} y={height - 2} className="chart-title axis-caption">
                Frequency # of startups
              </text>

              <text
                x={24}
                y={height / 2}
                className="chart-title axis-caption"
                transform={`rotate(-90 24 ${height / 2})`}
              >
                Valuation of startup (EUR m)
              </text>

              <line x1={scaleX(58)} y1={scaleY(85)} x2={scaleX(290)} y2={scaleY(104)} className="pl-callout-gold" />
              <text x={scaleX(325)} y={scaleY(107)} className="pl-callout-title-gold">
                3 startups in a 100
              </text>
              <text x={scaleX(325)} y={scaleY(99)} className="pl-callout-text-gold">
                will reach a EUR 100m valuation
              </text>

              <line x1={scaleX(540)} y1={scaleY(22)} x2={scaleX(690)} y2={scaleY(31)} className="pl-callout-orange" />
              <text x={scaleX(705)} y={scaleY(34)} className="pl-callout-title-orange">
                80 out of 100 startups
              </text>
              <text x={scaleX(705)} y={scaleY(26)} className="pl-callout-text-orange">
                never get past the seed stage
              </text>
            </svg>
          </div>

          <p className="pl-source">Quelle: illustrative Rekonstruktion im Stil der Bachelorarbeit.</p>
        </article>
      </section>
    </main>
  )
}
 