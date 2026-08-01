import { useEffect, useMemo } from 'react'
import './App.css'
import './Graphik4.css'

type KPoint = {
  key: string
  average: number
}

const width = 980
const height = 500
const margin = { top: 38, right: 70, bottom: 84, left: 74 }

type ParsedTable = {
  headers: string[]
  rows: Record<string, string>[]
}

type KMetricDefinition = {
  key: string
  aliases: Array<RegExp | string>
}

type ProfileBasis = {
  label: string
  rows: ParsedTable['rows']
}

const STORAGE_KEYS = {
  istInput: 'lean-dashboard-ist-input',
} as const

const metricDefinitions: KMetricDefinition[] = [
  { key: 'K1', aliases: [/\bk1\b/i, 'mvp-speed', 'mvp speed'] },
  { key: 'K2', aliases: [/\bk2\b/i, 'hypothesen'] },
  { key: 'K3', aliases: [/\bk3\b/i, 'validierung'] },
  { key: 'K4', aliases: [/\bk4\b/i, 'low-code'] },
  { key: 'K5', aliases: [/\bk5\b/i, 'initial burn', 'initial-burn'] },
  { key: 'K6', aliases: [/\bk6\b/i, 'kern-kpis', 'kpis'] },
  { key: 'K7', aliases: [/\bk7\b/i, 'pivot'] },
  { key: 'K9', aliases: [/\bk9\b/i, 'co-creation'] },
  { key: 'K10', aliases: [/\bk10\b/i, 'pmf vor skalierung', 'pmf-vor-skalierung'] },
]

export default function Graphik4Page() {
  const parsedIst = useMemo(() => {
    if (typeof window === 'undefined') {
      return { headers: [], rows: [] } satisfies ParsedTable
    }
    const input = window.localStorage.getItem(STORAGE_KEYS.istInput) ?? ''
    return parseTable(input)
  }, [])

  const { rows: profileRows, label: profileLabel } = useMemo(() => buildSuccessProfileBasis(parsedIst), [parsedIst])
  const kData = useMemo(() => buildKAverages(parsedIst, profileRows), [parsedIst, profileRows])
  const observedMax = useMemo(() => Math.max(0, ...kData.map((item) => item.average)), [kData])
  const maxValue = useMemo(() => {
    const upperBound = Math.max(5, observedMax)
    return Math.ceil(upperBound)
  }, [observedMax])
  const yTicks = useMemo(() => buildYAxisTicks(maxValue), [maxValue])

  const plotWidth = width - margin.left - margin.right
  const plotHeight = height - margin.top - margin.bottom
  const safeCount = Math.max(1, kData.length)
  const barWidth = (plotWidth / safeCount) * 0.62

  const minValue = 0

  const scaleX = (index: number) => {
    if (safeCount <= 1) {
      return margin.left
    }
    return margin.left + (index / (safeCount - 1)) * plotWidth
  }

  const scaleY = (value: number) => margin.top + plotHeight - ((value - minValue) / (maxValue - minValue)) * plotHeight

  useEffect(() => {
    document.body.classList.add('g4-white-bg')
    return () => {
      document.body.classList.remove('g4-white-bg')
    }
  }, [])

  return (
    <main className="app-shell g4-page">
      <section className="chart-grid">
        <article className="chart-card compare-card g4-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Typisches Erfolgsprofil</h2>
              <p>{profileLabel} · {profileRows.length} Datensätze · {kData.length} K-Kennzahlen</p>
            </div>
          </div>

          <div className="chart-wrap g4-chart-wrap">
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Bar chart showing the typical success profile for K metrics based on current IST data">
              <rect x={margin.left} y={margin.top} width={plotWidth} height={plotHeight} rx="16" className="plot-area" />

              {yTicks.slice(1, -1).map((tick) => (
                <line
                  key={`y-grid-${tick}`}
                  x1={margin.left}
                  y1={scaleY(tick)}
                  x2={width - margin.right}
                  y2={scaleY(tick)}
                  className="grid-line"
                />
              ))}

              <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} className="axis-line" />
              <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} className="axis-line" />

              {kData.map((point, index) => {
                const barX = scaleX(index) - barWidth / 2
                const barY = scaleY(point.average)
                const barHeight = height - margin.bottom - barY

                return (
                  <g key={`k-bar-${point.key}`}>
                    <rect
                      x={barX}
                      y={barY}
                      width={barWidth}
                      height={Math.max(2, barHeight)}
                      rx="8"
                      className="g4-bar"
                    />
                    <text x={scaleX(index)} y={barY - 8} className="g4-bar-value" textAnchor="middle">
                      {formatNumber(point.average)}
                    </text>
                  </g>
                )
              })}

              {kData.map((point, index) => (
                <g key={`x-tick-${point.key}`}>
                  <line
                    x1={scaleX(index)}
                    y1={height - margin.bottom}
                    x2={scaleX(index)}
                    y2={height - margin.bottom + 8}
                    className="tick-mark"
                  />
                  <text x={scaleX(index)} y={height - margin.bottom + 28} className="axis-tick center">
                    {point.key}
                  </text>
                </g>
              ))}

              {yTicks.map((tick) => (
                <g key={`y-tick-${tick}`}>
                  <line x1={margin.left - 8} y1={scaleY(tick)} x2={margin.left} y2={scaleY(tick)} className="tick-mark" />
                  <text x={margin.left - 14} y={scaleY(tick) + 4} className="axis-tick y-tick-label">
                    {tick}
                  </text>
                </g>
              ))}

              <text x={width / 2} y={height - 12} className="chart-title axis-caption">
                K-Kennzahlen
              </text>
              <text x={30} y={height / 2} className="chart-title axis-caption" transform={`rotate(-90 30 ${height / 2})`}>
                Erfolgsprofil
              </text>
            </svg>
          </div>
        </article>
      </section>
    </main>
  )
}

function parseTable(input: string): ParsedTable {
  const trimmed = input.trim()
  if (!trimmed) {
    return { headers: [], rows: [] }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return { headers: [], rows: [] }
  }

  const delimiter = detectDelimiter(lines[0])
  const headers = splitRow(lines[0], delimiter)

  const rows = lines.slice(1).map((line) => {
    const cells = splitRow(line, delimiter)
    const row: Record<string, string> = {}
    headers.forEach((header, index) => {
      row[header] = (cells[index] ?? '').trim()
    })
    return row
  })

  return { headers, rows }
}

function buildKAverages(table: ParsedTable, selectedRows: ParsedTable['rows']): KPoint[] {
  return metricDefinitions
    .map((definition) => {
      const header = findHeaderForMetric(table.headers, definition.aliases)
      if (!header) {
        return null
      }

      const values = selectedRows
        .map((row) => parseNumericValue(row[header]))
        .filter((value): value is number => Number.isFinite(value))

      if (values.length === 0) {
        return null
      }

      const avg = values.reduce((sum, value) => sum + value, 0) / values.length
      return { key: definition.key, average: avg } satisfies KPoint
    })
    .filter((point): point is KPoint => point !== null)
}

function buildSuccessProfileBasis(table: ParsedTable): ProfileBasis {
  const statusHeader = findHeaderForMetric(table.headers, [/status/i, 'status / cluster'])
  const scoreHeader = findHeaderForMetric(table.headers, ['gesamtscore', 'gesamterfolg', 'score', 'erfolg'])

  if (statusHeader) {
    const successRows = table.rows.filter((row) => isSuccessStatus(row[statusHeader]))
    if (successRows.length > 0) {
      return { label: 'Status = Erfolgreich', rows: successRows }
    }
  }

  if (scoreHeader) {
    const rankedRows = [...table.rows]
      .map((row) => ({
        row,
        score: parseNumericValue(row[scoreHeader]),
      }))
      .filter((entry) => Number.isFinite(entry.score))
      .sort((left, right) => right.score - left.score)

    const keepCount = Math.max(3, Math.ceil(rankedRows.length * 0.25))
    return {
      label: 'Fallback: Top-Quartil nach Score',
      rows: rankedRows.slice(0, keepCount).map((entry) => entry.row),
    }
  }

  return {
    label: 'Fallback: gesamter Datensatz',
    rows: table.rows,
  }
}

function isSuccessStatus(value: string): boolean {
  return /erfolgreich|success|successful|growth|active/i.test(value)
}

function findHeaderForMetric(headers: string[], aliases: Array<RegExp | string>): string | null {
  for (const alias of aliases) {
    if (alias instanceof RegExp) {
      const match = headers.find((header) => alias.test(header))
      if (match) {
        return match
      }
      continue
    }

    const needle = normalizeHeader(alias)
    const match = headers.find((header) => normalizeHeader(header).includes(needle))
    if (match) {
      return match
    }
  }

  return null
}

function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[():_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function parseNumericValue(value: string): number {
  const cleaned = value.replace(/[^\d.,-]/g, '').replace(',', '.')
  return Number(cleaned)
}

function splitRow(line: string, delimiter: string): string[] {
  return line.split(delimiter).map((part) => part.trim())
}

function detectDelimiter(line: string): string {
  if (line.includes('\t')) {
    return '\t'
  }
  if (line.includes(';')) {
    return ';'
  }
  return ','
}

function buildYAxisTicks(maxValue: number): number[] {
  if (maxValue <= 5) {
    return [0, 1, 2, 3, 4, 5]
  }

  const step = Math.ceil(maxValue / 5)
  const ticks: number[] = []
  for (let value = 0; value <= maxValue; value += step) {
    ticks.push(value)
  }
  if (ticks[ticks.length - 1] !== maxValue) {
    ticks.push(maxValue)
  }
  return ticks
}

function formatNumber(value: number): string {
  if (Math.abs(value) >= 10) {
    return value.toFixed(1)
  }
  return value.toFixed(2)
}
