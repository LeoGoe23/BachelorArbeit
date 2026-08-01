import { useEffect } from 'react'
import './App.css'
import './Graphik3.css'

type StatusBar = {
  label: string
  count: number
  color: string
}

const width = 1100
const height = 460
const margin = { top: 40, right: 70, bottom: 48, left: 360 }

const statusData: StatusBar[] = [
  { label: 'B2B SaaS & Enterprise Software', count: 42, color: '#1f77b4' },
  { label: 'E-Commerce / Handel / D2C', count: 18, color: '#17becf' },
  { label: 'Marktplaetze / Plattformen / Netzwerke', count: 12, color: '#2ca02c' },
  { label: 'Marketing / Analytics / Agentur', count: 14, color: '#ff7f0e' },
  { label: 'Consumer Apps / Content / EdTech / Health', count: 14, color: '#9467bd' },
]

const maxCount = Math.max(...statusData.map((d) => d.count))
const xTicks = [10, 20, 30, 40]

export default function Graphik3Page() {
  const plotWidth = width - margin.left - margin.right
  const plotHeight = height - margin.top - margin.bottom
  const barHeight = plotHeight / statusData.length
  const barChartHeight = (barHeight * 0.75)

  const scaleValue = (value: number) => (value / maxCount) * plotWidth

  useEffect(() => {
    document.body.classList.add('st-white-bg')
    return () => {
      document.body.classList.remove('st-white-bg')
    }
  }, [])

  return (
    <main className="app-shell st-page">
      <section className="chart-grid">
        <article className="chart-card compare-card st-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Verteilung der Geschaeftsmodell-Gruppen</h2>
              <p>K3: Aufteilung von 100 Geschaeftsmodellen auf 5 Hauptkategorien</p>
            </div>
          </div>

          <div className="chart-wrap st-chart-wrap">
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart showing distribution across five business model groups">
              {/* Grid lines */}
              {xTicks.map((tick) => (
                <g key={`grid-${tick}`}>
                  <line
                    x1={margin.left + scaleValue(tick)}
                    y1={margin.top}
                    x2={margin.left + scaleValue(tick)}
                    y2={height - margin.bottom}
                    className="grid-line"
                  />
                  <text x={margin.left + scaleValue(tick)} y={height - margin.bottom + 24} className="axis-tick center">
                    {tick}
                  </text>
                </g>
              ))}

              {/* Axis */}
              <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} className="axis-line" />
              <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} className="axis-line" />

              {/* Bars */}
              {statusData.map((item, index) => {
                const yPosition = margin.top + (index * barHeight) + (barHeight - barChartHeight) / 2

                return (
                  <g key={item.label}>
                    {/* Bar */}
                    <rect
                      x={margin.left}
                      y={yPosition}
                      width={scaleValue(item.count)}
                      height={barChartHeight}
                      className="st-bar"
                      fill={item.color}
                      opacity="0.85"
                    />

                    {/* Count label inside bar */}
                    <text
                      x={margin.left + scaleValue(item.count) - 12}
                      y={yPosition + barChartHeight / 2 + 5}
                      className="st-bar-label"
                      textAnchor="end"
                    >
                      {item.count}
                    </text>

                    {/* Status label */}
                    <text x={margin.left - 14} y={yPosition + barChartHeight / 2 + 5} className="st-status-label" textAnchor="end">
                      {item.label}
                    </text>
                  </g>
                )
              })}

              {/* X-axis label */}
              <text x={width / 2} y={height - 8} className="chart-title axis-caption">
                Anzahl Geschaeftsmodelle
              </text>
            </svg>
          </div>

        </article>
      </section>
    </main>
  )
}
