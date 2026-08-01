import { useEffect, useMemo, useState } from 'react'
import './App.css'
import datasetText from './dataset.txt?raw'

type TableRow = Record<string, string>

type ParsedTable = {
  headers: string[]
  rows: TableRow[]
  delimiter: string
}

type NumericColumn = {
  name: string
  values: number[]
  mean: number
  min: number
  max: number
  coverage: number
}

type PairSeries = {
  x: number
  y: number
}

type TripleSeriesPoint = {
  x: number
  y: number
  z: number
}
type TripleChartMode = 'color' | 'bubble' | 'pairgrid'

type Regression = {
  slope: number
  intercept: number
}

type CorrelationInsights = {
  sampleSize: number
  visibleSize: number
  excluded: number
  pearsonRaw: number | null
  pearsonVisible: number | null
  spearmanVisible: number | null
  rSquaredVisible: number | null
  duplicateGroups: number
  repeatedPoints: number
}

type CorrelationEntry = {
  x: string
  y: string
  value: number
}

type StatusBar = {
  label: string
  count: number
  color: string
}

type BoxplotQuartiles = {
  min: number
  q1: number
  median: number
  q3: number
  max: number
  outliers: number[]
}

type BoxplotMarker = {
  label: string
  value: number
}

type OutlierMethod = 'trim' | 'iqr'
type HeatmapMetric = 'pearson' | 'spearman'

const STORAGE_KEYS = {
  xColumn: 'lean-dashboard-x-column',
  yColumn: 'lean-dashboard-y-column',
  hideOutliers: 'lean-dashboard-hide-outliers',
  outlierMethod: 'lean-dashboard-outlier-method',
  distributionColumn: 'lean-dashboard-distribution-column',
  tripleXColumn: 'lean-dashboard-triple-x-column',
  tripleYColumn: 'lean-dashboard-triple-y-column',
  tripleZColumn: 'lean-dashboard-triple-z-column',
  tripleChartMode: 'lean-dashboard-triple-chart-mode',
  boxplotColumn: 'lean-dashboard-boxplot-column',
  boxplotTopTrim: 'lean-dashboard-boxplot-top-trim',
} as const

const demoData = datasetText

function App() {
  const [xColumn, setXColumn] = useState(() => loadStoredText(STORAGE_KEYS.xColumn, ''))
  const [yColumn, setYColumn] = useState(() => loadStoredText(STORAGE_KEYS.yColumn, ''))
  const [hideOutliers] = useState(() => loadStoredBoolean(STORAGE_KEYS.hideOutliers, true))
  const [outlierMethod] = useState<OutlierMethod>(() => loadStoredOutlierMethod())
  const [distributionColumn, setDistributionColumn] = useState(() => {
    const stored = loadStoredText(STORAGE_KEYS.distributionColumn, '')
    return stored || 'Status'
  })
  const [tripleXColumn, setTripleXColumn] = useState(() => loadStoredText(STORAGE_KEYS.tripleXColumn, ''))
  const [tripleYColumn, setTripleYColumn] = useState(() => loadStoredText(STORAGE_KEYS.tripleYColumn, ''))
  const [tripleZColumn, setTripleZColumn] = useState(() => loadStoredText(STORAGE_KEYS.tripleZColumn, ''))
  const [tripleChartMode, setTripleChartMode] = useState<TripleChartMode>(() => loadStoredTripleChartMode())
  const [boxplotColumn, setBoxplotColumn] = useState(() => {
    const stored = loadStoredText(STORAGE_KEYS.boxplotColumn, '')
    return stored || 'MVP-Speed'
  })
  const [boxplotTopTrim, setBoxplotTopTrim] = useState<number>(() => loadStoredBoxplotTopTrim())
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>('pearson')
  const [heatmapHideOutliers, setHeatmapHideOutliers] = useState<boolean>(true)
  const [heatmapOutlierMethod, setHeatmapOutlierMethod] = useState<OutlierMethod>('trim')
  const [heatmapColumns, setHeatmapColumns] = useState<string[]>([])

  const activeInput = demoData

  const parsed = useMemo(() => parseTable(activeInput), [activeInput])
  const datasetSummary = `${parsed.rows.length} Datensätze · ${parsed.headers.length} Spalten`
  const numericColumns = useMemo(() => getNumericColumns(parsed), [parsed])
  const numericColumnNames = useMemo(() => numericColumns.map((column) => column.name), [numericColumns])
  const selectedDistributionColumn = useMemo(
    () => resolveSelectedColumn(distributionColumn, parsed.headers, parsed.headers[0] ?? 'Status'),
    [distributionColumn, parsed.headers],
  )
  const defaultX = numericColumns[0]?.name ?? ''
  const defaultY = numericColumns.find((column) => column.name !== defaultX)?.name ?? defaultX
  const selectedX = useMemo(
    () => resolveSelectedColumn(xColumn, numericColumnNames, defaultX),
    [xColumn, numericColumnNames, defaultX],
  )
  const selectedY = useMemo(
    () => resolveSelectedColumn(yColumn, numericColumnNames, defaultY),
    [yColumn, numericColumnNames, defaultY],
  )
  const defaultTripleX = useMemo(
    () => pickPreferredColumn(numericColumnNames, ['mvp-speed', 'k1', 'mvp']),
    [numericColumnNames],
  )
  const defaultTripleY = useMemo(
    () => pickPreferredColumn(numericColumnNames, ['hypothesen', 'k2', 'test']),
    [numericColumnNames],
  )
  const defaultTripleZ = useMemo(
    () => pickPreferredColumn(numericColumnNames, ['gesamtscore', 'gesamterfolg', 'gesamt', 'score', 'erfolg']),
    [numericColumnNames],
  )
  const selectedTripleX = useMemo(
    () => resolveSelectedColumn(tripleXColumn, numericColumnNames, defaultTripleX),
    [tripleXColumn, numericColumnNames, defaultTripleX],
  )
  const selectedTripleY = useMemo(
    () => resolveSelectedColumn(tripleYColumn, numericColumnNames, defaultTripleY),
    [tripleYColumn, numericColumnNames, defaultTripleY],
  )
  const selectedTripleZ = useMemo(
    () => resolveSelectedColumn(tripleZColumn, numericColumnNames, defaultTripleZ),
    [tripleZColumn, numericColumnNames, defaultTripleZ],
  )
  const pairSeries = useMemo(
    () => buildPairSeries(parsed, selectedX, selectedY),
    [parsed, selectedX, selectedY],
  )
  const topCorrelations = useMemo(
    () => buildTopCorrelations(parsed, numericColumns, hideOutliers, outlierMethod),
    [parsed, numericColumns, hideOutliers, outlierMethod],
  )
  const correlationInsights = useMemo(
    () => buildCorrelationInsights(pairSeries, hideOutliers, outlierMethod),
    [pairSeries, hideOutliers, outlierMethod],
  )
  const statusDistribution = useMemo(
    () => countColumnDistribution(parsed, selectedDistributionColumn),
    [parsed, selectedDistributionColumn],
  )
  const tripleSeries = useMemo(
    () => buildTripleSeries(parsed, selectedTripleX, selectedTripleY, selectedTripleZ),
    [parsed, selectedTripleX, selectedTripleY, selectedTripleZ],
  )
  const tripleCorrelations = useMemo(() => {
    if (tripleSeries.length < 2) {
      return null
    }

    return {
      xy: pearsonFromPairs(tripleSeries.map((point) => ({ x: point.x, y: point.y }))),
      xz: pearsonFromPairs(tripleSeries.map((point) => ({ x: point.x, y: point.z }))),
      yz: pearsonFromPairs(tripleSeries.map((point) => ({ x: point.y, y: point.z }))),
      size: tripleSeries.length,
    }
  }, [tripleSeries])

  const boxplotData = useMemo(
    () => (boxplotColumn ? computeBoxplotQuartiles(parsed, boxplotColumn, boxplotTopTrim) : null),
    [parsed, boxplotColumn, boxplotTopTrim],
  )
  const selectedHeatmapColumns = useMemo(() => {
    const valid = heatmapColumns.filter((column) => numericColumnNames.includes(column))
    if (valid.length >= 2) {
      return valid
    }
    return numericColumnNames.slice(0, Math.min(8, numericColumnNames.length))
  }, [heatmapColumns, numericColumnNames])
  const heatmapMatrix = useMemo(
    () =>
      buildCorrelationHeatmap(
        parsed,
        selectedHeatmapColumns,
        heatmapMetric,
        heatmapHideOutliers,
        heatmapOutlierMethod,
      ),
    [parsed, selectedHeatmapColumns, heatmapMetric, heatmapHideOutliers, heatmapOutlierMethod],
  )
  const boxplotMarker = useMemo(() => {
    if (!boxplotColumn) {
      return null
    }

    const markerValue = /mvp|k1|speed/i.test(boxplotColumn) ? 8
      : /hypothes|k2/i.test(boxplotColumn) ? 4
      : 2

    return {
      label: 'GutscheinFabrik',
      value: markerValue,
    } satisfies BoxplotMarker
  }, [boxplotColumn])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.xColumn, selectedX)
  }, [selectedX])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.yColumn, selectedY)
  }, [selectedY])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.hideOutliers, String(hideOutliers))
  }, [hideOutliers])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.outlierMethod, outlierMethod)
  }, [outlierMethod])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.distributionColumn, selectedDistributionColumn)
  }, [selectedDistributionColumn])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.tripleXColumn, tripleXColumn)
  }, [tripleXColumn])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.tripleYColumn, tripleYColumn)
  }, [tripleYColumn])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.tripleZColumn, tripleZColumn)
  }, [tripleZColumn])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.tripleChartMode, tripleChartMode)
  }, [tripleChartMode])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.boxplotColumn, boxplotColumn)
  }, [boxplotColumn])

  useEffect(() => {
    saveStoredValue(STORAGE_KEYS.boxplotTopTrim, String(boxplotTopTrim))
  }, [boxplotTopTrim])

  useEffect(() => {
    if (numericColumnNames.length === 0 || heatmapColumns.length > 0) {
      return
    }
    setHeatmapColumns(numericColumnNames.slice(0, Math.min(8, numericColumnNames.length)))
  }, [numericColumnNames, heatmapColumns.length])


  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="topbar-main">
          <div className="topbar-brand-wrap">
            <div className="topbar-brand">Bachelorarbeit Leonhard Götz, Datenbasis und Auswertung</div>
            <div className="topbar-meta">{datasetSummary}</div>
          </div>
          <nav className="topbar-nav" aria-label="Seiten">
            <a href="/">Start</a>
            <a href="/graphik1">Grafik 1</a>
            <a href="/graphik2">Grafik 2</a>
            <a href="/graphik3">Grafik 3</a>
            <a href="/graphik4">Grafik 4</a>
          </nav>
        </div>
        <div className="topbar-divider" aria-hidden="true" />
      </header>

      <section className="compare-picker-panel">
        <h2>Was soll verglichen werden?</h2>
        <p className="compare-intro">
          Hier wählst du zuerst die zwei Kennzahlen für den direkten Vergleich. Die Auswahl für die
          Status-Verteilung steht direkt über der Statistik. Die Ergebnisse werden direkt in den Diagrammen darunter
          angezeigt; in der Bachelorarbeit
          findest du das im Abschnitt "Datenbasis und Auswertung".
        </p>

        <div className="control-box-grid">
          <article className="control-box">
            <h3>Vergleich auswählen</h3>
            <div className="compare-picker">
              <label>
                X-Spalte
                <select value={selectedX} onChange={(event) => setXColumn(event.target.value)}>
                  {numericColumns.map((column) => (
                    <option key={column.name} value={column.name}>
                      {column.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Y-Spalte
                <select value={selectedY} onChange={(event) => setYColumn(event.target.value)}>
                  {numericColumns.map((column) => (
                    <option key={column.name} value={column.name}>
                      {column.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </article>
        </div>
      </section>

      <section className="correlation-panel">
        <div className="panel-head">
          <div>
            <h2>Stärkste Korrelationen</h2>
            <p>Klicke auf ein Paar, um die Grafik sofort darauf umzuschalten.</p>
          </div>
        </div>

        {topCorrelations.length > 0 ? (
          <div className="correlation-list">
            {topCorrelations.slice(0, 8).map((entry) => {
              const active = entry.x === selectedX && entry.y === selectedY

              return (
                <button
                  key={`${entry.x}-${entry.y}`}
                  type="button"
                  className={`correlation-item${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setXColumn(entry.x)
                    setYColumn(entry.y)
                  }}
                >
                  <span className="correlation-pair">{entry.x} ↔ {entry.y}</span>
                  <span className="correlation-value">r = {formatCorrelation(entry.value)}</span>
                </button>
              )
            })}
          </div>
        ) : (
          <div className="empty-state">Sobald mehrere numerische Spalten erkannt werden, erscheinen sie hier.</div>
        )}
      </section>

      <section className="chart-grid">
        <article className="chart-card compare-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Muster im Datensatz</h2>
              <p>{selectedX && selectedY ? `${selectedX} gegen ${selectedY}` : 'Wähle zwei numerische Spalten'}</p>
            </div>
          </div>

          {pairSeries.length > 1 ? (
            <>
              <ScatterPlot
                points={pairSeries}
                xLabel={selectedX}
                yLabel={selectedY}
                hideOutliers={hideOutliers}
                outlierMethod={outlierMethod}
                focusCluster={false}
              />
            </>
          ) : (
            <div className="empty-state">Für diese Auswahl sind keine passenden Zahlen gefunden worden.</div>
          )}
        </article>
      </section>

      {pairSeries.length > 1 && correlationInsights ? (
        <section className="insights-panel insights-panel-outside">
          <p className="insight-note">
            {correlationInsights.duplicateGroups > 0
              ? `Die sichtbaren Häufungen sind keine berechneten Cluster. ${correlationInsights.repeatedPoints} identische Wertepaare wurden leicht versetzt dargestellt, damit Mehrfachnennungen sichtbar bleiben.`
              : 'Es werden keine statistischen Cluster berechnet. Die Punktlage zeigt nur die tatsächliche Verteilung der Werte.'}
          </p>

          <div className="coefficient-grid">
            <article className="coefficient-card">
              <span className="coefficient-label">Pearson r</span>
              <strong>{formatMetricValue(correlationInsights.pearsonRaw)}</strong>
              <p>{describeCorrelation(correlationInsights.pearsonRaw, 'linear')}</p>
              <p className="coefficient-formula">Formel: r = Σ[(xᵢ−x̄)(yᵢ−ȳ)] / √(Σ(xᵢ−x̄)² · Σ(yᵢ−ȳ)²)</p>
            </article>

            <article className="coefficient-card">
              <span className="coefficient-label">Pearson r bereinigt</span>
              <strong>{formatMetricValue(correlationInsights.pearsonVisible)}</strong>
              <p>{describeCorrelation(correlationInsights.pearsonVisible, 'linear')}</p>
              <p className="coefficient-formula">Formel: dieselbe Berechnung, aber nur mit sichtbaren Werten.</p>
            </article>

            <article className="coefficient-card">
              <span className="coefficient-label">Spearman ρ</span>
              <strong>{formatMetricValue(correlationInsights.spearmanVisible)}</strong>
              <p>{describeCorrelation(correlationInsights.spearmanVisible, 'monotonic')}</p>
              <p className="coefficient-formula">Formel: ρ = 1 − 6Σdᵢ² / [n(n²−1)] mit Rangunterschieden dᵢ.</p>
            </article>

            <article className="coefficient-card">
              <span className="coefficient-label">R²</span>
              <strong>{formatMetricValue(correlationInsights.rSquaredVisible)}</strong>
              <p>{describeRSquared(correlationInsights.rSquaredVisible)}</p>
              <p className="coefficient-formula">Formel: R² = r², also das Quadrat des Pearson-Koeffizienten.</p>
            </article>
          </div>

          <p className="insight-footnote">
            Grundlage: {correlationInsights.visibleSize} sichtbare Wertepaare
            {correlationInsights.excluded > 0 ? `, ${correlationInsights.excluded} als Ausreißer ausgeblendet` : ''}
            {' · '}
            insgesamt {correlationInsights.sampleSize} Beobachtungen.
          </p>
        </section>
      ) : null}

      <div className="graph-divider" aria-hidden="true" />

      <section className="chart-grid chart-grid-separated">
        <article className="chart-card triple-controls-panel">
          <div className="triple-controls">
            <label>
              Kennzahl X
              <select value={selectedTripleX} onChange={(event) => setTripleXColumn(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={`triple-x-${column.name}`} value={column.name}>
                    {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Kennzahl Y
              <select value={selectedTripleY} onChange={(event) => setTripleYColumn(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={`triple-y-${column.name}`} value={column.name}>
                    {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Kennzahl Z (Blasengröße)
              <select value={selectedTripleZ} onChange={(event) => setTripleZColumn(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={`triple-z-${column.name}`} value={column.name}>
                    {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Darstellung
              <select value={tripleChartMode} onChange={(event) => setTripleChartMode(event.target.value as TripleChartMode)}>
                <option value="pairgrid">Pair-Grid (beste Übersicht)</option>
                <option value="color">Farb-Scatter (klar)</option>
                <option value="bubble">Bubble-Plot</option>
              </select>
            </label>
          </div>
        </article>

        <article className="chart-card compare-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>3-Kennzahlen-Vergleich</h2>
              <p>Korrelation zwischen K1, K2 und Gesamterfolg als gemeinsame Sicht.</p>
            </div>
          </div>

          {selectedTripleX && selectedTripleY && selectedTripleZ && tripleSeries.length > 1 ? (
            tripleChartMode === 'pairgrid' ? (
              <TriplePairGrid
                points={tripleSeries}
                xLabel={selectedTripleX}
                yLabel={selectedTripleY}
                zLabel={selectedTripleZ}
              />
            ) : tripleChartMode === 'color' ? (
              <ColorMetricPlot
                points={tripleSeries}
                xLabel={selectedTripleX}
                yLabel={selectedTripleY}
                zLabel={selectedTripleZ}
              />
            ) : (
              <BubbleMetricPlot
                points={tripleSeries}
                xLabel={selectedTripleX}
                yLabel={selectedTripleY}
                zLabel={selectedTripleZ}
              />
            )
          ) : (
            <div className="empty-state">Für den 3er-Vergleich bitte drei numerische Spalten mit ausreichend Werten wählen.</div>
          )}
        </article>
      </section>

      {selectedTripleX && selectedTripleY && selectedTripleZ && tripleSeries.length > 1 && tripleCorrelations ? (
        <section className="insights-panel triple-insights-outside">
          <div className="triple-correlation-grid">
            <article className="coefficient-card">
              <span className="coefficient-label">{selectedTripleX} ↔ {selectedTripleY}</span>
              <strong>{formatMetricValue(tripleCorrelations.xy)}</strong>
              <p>{describeCorrelation(tripleCorrelations.xy, 'linear')}</p>
            </article>
            <article className="coefficient-card">
              <span className="coefficient-label">{selectedTripleX} ↔ {selectedTripleZ}</span>
              <strong>{formatMetricValue(tripleCorrelations.xz)}</strong>
              <p>{describeCorrelation(tripleCorrelations.xz, 'linear')}</p>
            </article>
            <article className="coefficient-card">
              <span className="coefficient-label">{selectedTripleY} ↔ {selectedTripleZ}</span>
              <strong>{formatMetricValue(tripleCorrelations.yz)}</strong>
              <p>{describeCorrelation(tripleCorrelations.yz, 'linear')}</p>
            </article>
          </div>
        </section>
      ) : null}

      {statusDistribution.length > 0 ? (
        <>
          <div className="graph-divider" aria-hidden="true" />
          <section className="chart-grid status-distribution-grid">
          <article className="chart-card compare-card">
            <label className="distribution-picker">
              Haeufigkeitsverteilung
              <select value={selectedDistributionColumn} onChange={(event) => setDistributionColumn(event.target.value)}>
                {parsed.headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))}
              </select>
            </label>

            <div className="panel-head compare-head">
              <div className="compare-title-block">
                <h2>Häufigkeitsverteilung: {selectedDistributionColumn}</h2>
                <p>Häufigkeit der verschiedenen Werte in dieser Spalte</p>
              </div>
            </div>

            <div className="chart-wrap status-chart-wrap">
              <StatusDistributionChart data={statusDistribution} />
            </div>
          </article>
          </section>
        </>
      ) : null}

      <div className="graph-divider" aria-hidden="true" />

      <div className="graph-divider" aria-hidden="true" />

      <section className="chart-grid boxplot-distribution-grid">
        <article className="chart-card triple-controls-panel">
          <div className="panel-head">
            <div>
              <h2>Boxplot-Einstellungen</h2>
              <p>{boxplotTopTrim > 0 ? `Oben entfernt: ${boxplotTopTrim}.` : 'Keine oberen Ausreißer entfernt.'}</p>
            </div>
          </div>

          <div className="boxplot-controls">
            <label>
              Spalte
              <select value={boxplotColumn} onChange={(event) => setBoxplotColumn(event.target.value)}>
                {numericColumns.map((column) => (
                  <option key={`boxplot-col-${column.name}`} value={column.name}>
                    {column.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Obere Ausreißer entfernen
              <select value={String(boxplotTopTrim)} onChange={(event) => setBoxplotTopTrim(Number(event.target.value))}>
                <option value="0">Keine</option>
                <option value="1">Top 1</option>
                <option value="2">Top 2</option>
                <option value="3">Top 3</option>
                <option value="5">Top 5</option>
              </select>
            </label>
          </div>
        </article>

        <article className="chart-card compare-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Boxplot-Analyse: {boxplotColumn}</h2>
              <p>Verteilungsform und Ausreißer einer Kennzahl.</p>
            </div>
          </div>

          <div className="chart-wrap boxplot-chart-wrap">
            {boxplotData ? (
              <BoxplotChart data={boxplotData} label={boxplotColumn} marker={boxplotMarker} />
            ) : (
              <div className="empty-state">Wähle eine numerische Spalte für die Boxplot-Analyse.</div>
            )}
          </div>
        </article>
      </section>

      <div className="graph-divider" aria-hidden="true" />

      <section className="chart-grid heatmap-grid">
        <article className="chart-card triple-controls-panel">
          <div className="panel-head">
            <div>
              <h2>Korrelations-Heatmap</h2>
              <p>Eigene Auswahl nur für die Heatmap, unabhängig von der Auswahl oben.</p>
            </div>
          </div>

          <div className="heatmap-controls">
            <label>
              Metrik
              <select value={heatmapMetric} onChange={(event) => setHeatmapMetric(event.target.value as HeatmapMetric)}>
                <option value="pearson">Pearson r</option>
                <option value="spearman">Spearman ρ</option>
              </select>
            </label>

            <label className="switch-label">
              <input
                type="checkbox"
                checked={heatmapHideOutliers}
                onChange={(event) => setHeatmapHideOutliers(event.target.checked)}
              />
              Ausreißer ausblenden
            </label>

            {heatmapHideOutliers ? (
              <label>
                Methode
                <select
                  value={heatmapOutlierMethod}
                  onChange={(event) => setHeatmapOutlierMethod(event.target.value as OutlierMethod)}
                >
                  <option value="trim">5%-95% Trim</option>
                  <option value="iqr">IQR (1.5x)</option>
                </select>
              </label>
            ) : null}
          </div>

          <label className="heatmap-multi-label">
            Spaltenauswahl für die Heatmap
            <select
              multiple
              size={Math.min(10, Math.max(5, numericColumnNames.length))}
              value={selectedHeatmapColumns}
              onChange={(event) => {
                const selected = Array.from(event.target.selectedOptions).map((option) => option.value)
                setHeatmapColumns(selected)
              }}
            >
              {numericColumnNames.map((column) => (
                <option key={`heatmap-col-${column}`} value={column}>
                  {column}
                </option>
              ))}
            </select>
          </label>
        </article>

        <article className="chart-card compare-card">
          <div className="panel-head compare-head">
            <div className="compare-title-block">
              <h2>Heatmap aller Paar-Korrelationen</h2>
              <p>{heatmapMatrix.labels.length} Kennzahlen in der Matrix.</p>
            </div>
          </div>

          {heatmapMatrix.labels.length > 1 ? (
            <CorrelationHeatmapChart labels={heatmapMatrix.labels} matrix={heatmapMatrix.matrix} />
          ) : (
            <div className="empty-state">Bitte mindestens zwei numerische Spalten in der Heatmap-Auswahl markieren.</div>
          )}
        </article>
      </section>

    </main>
  )
}

function parseTable(input: string): ParsedTable {
  const lines = input
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return { headers: [], rows: [], delimiter: '\t' }
  }

  const delimiter = detectDelimiter(lines)
  const parsedLines = lines.map((line) => parseDelimitedLine(line, delimiter))
  const headers = parsedLines[0]?.map((header) => header.trim()).filter(Boolean) ?? []

  const rows = parsedLines.slice(1).map((fields) => {
    const row: TableRow = {}

    headers.forEach((header, index) => {
      row[header] = (fields[index] ?? '').trim()
    })

    return row
  })

  return { headers, rows, delimiter }
}

function detectDelimiter(lines: string[]) {
  const sample = lines.slice(0, 5).join('\n')
  const candidates = ['\t', ';', ',', '|']

  return (
    candidates
      .map((delimiter) => ({
        delimiter,
        score: sample.split('\n').reduce((total, line) => total + parseDelimitedLine(line, delimiter).length, 0),
      }))
      .sort((left, right) => right.score - left.score)[0]?.delimiter ?? '\t'
  )
}

function parseDelimitedLine(line: string, delimiter: string) {
  const values: string[] = []
  let current = ''
  let quoted = false

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    const nextCharacter = line[index + 1]

    if (character === '"') {
      if (quoted && nextCharacter === '"') {
        current += '"'
        index += 1
      } else {
        quoted = !quoted
      }
      continue
    }

    if (character === delimiter && !quoted) {
      values.push(current)
      current = ''
      continue
    }

    current += character
  }

  values.push(current)
  return values
}

function getNumericColumns(parsed: ParsedTable): NumericColumn[] {
  return parsed.headers
    .map((header) => {
      const values = parsed.rows
        .map((row) => toNumber(row[header]))
        .filter((value): value is number => value !== null)

      if (values.length < 2) {
        return null
      }

      return {
        name: header,
        values,
        mean: average(values),
        min: Math.min(...values),
        max: Math.max(...values),
        coverage: values.length / Math.max(1, parsed.rows.length),
      }
    })
    .filter((column): column is NumericColumn => column !== null)
}

function buildPairSeries(parsed: ParsedTable, xName: string, yName: string) {
  if (!xName || !yName) {
    return []
  }

  return parsed.rows
    .map((row) => {
      const x = toNumber(row[xName])
      const y = toNumber(row[yName])

      return x !== null && y !== null ? { x, y } : null
    })
    .filter((point): point is PairSeries => point !== null)
}

function buildTripleSeries(parsed: ParsedTable, xName: string, yName: string, zName: string): TripleSeriesPoint[] {
  if (!xName || !yName || !zName) {
    return []
  }

  return parsed.rows
    .map((row) => {
      const x = toNumber(row[xName])
      const y = toNumber(row[yName])
      const z = toNumber(row[zName])

      return x !== null && y !== null && z !== null ? { x, y, z } : null
    })
    .filter((point): point is TripleSeriesPoint => point !== null)
}

function pickPreferredColumn(columns: string[], patterns: string[]) {
  if (columns.length === 0) {
    return ''
  }

  const byPattern = columns.find((column) => {
    const normalized = column.toLowerCase()
    return patterns.some((pattern) => normalized.includes(pattern))
  })

  return byPattern ?? columns[0]
}

function resolveSelectedColumn(selected: string, columns: string[], fallback: string) {
  if (selected && columns.includes(selected)) {
    return selected
  }

  if (fallback && columns.includes(fallback)) {
    return fallback
  }

  return columns[0] ?? ''
}

function buildTopCorrelations(
  parsed: ParsedTable,
  columns: NumericColumn[],
  excludeOutliers: boolean,
  outlierMethod: OutlierMethod,
) {
  const pairs: CorrelationEntry[] = []

  for (let left = 0; left < columns.length; left += 1) {
    for (let right = left + 1; right < columns.length; right += 1) {
      const x = columns[left].name
      const y = columns[right].name
      const value = pearsonCorrelation(parsed, x, y, excludeOutliers, outlierMethod)

      if (value === null) {
        continue
      }

      pairs.push({ x, y, value })
    }
  }

  return pairs.sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
}

function pearsonCorrelation(
  parsed: ParsedTable,
  xName: string,
  yName: string,
  excludeOutliers = false,
  outlierMethod: OutlierMethod = 'trim',
) {
  const rawPairs = buildPairSeries(parsed, xName, yName)
  const filtered = excludeOutliers ? filterOutlierPairs(rawPairs, outlierMethod) : null
  const pairs = filtered ? filtered.points : rawPairs

  return pearsonFromPairs(pairs)
}

function spearmanCorrelation(
  parsed: ParsedTable,
  xName: string,
  yName: string,
  excludeOutliers = false,
  outlierMethod: OutlierMethod = 'trim',
) {
  const rawPairs = buildPairSeries(parsed, xName, yName)
  const filtered = excludeOutliers ? filterOutlierPairs(rawPairs, outlierMethod) : null
  const pairs = filtered ? filtered.points : rawPairs

  return spearmanFromPairs(pairs)
}

function buildCorrelationHeatmap(
  parsed: ParsedTable,
  columns: string[],
  metric: HeatmapMetric,
  excludeOutliers: boolean,
  outlierMethod: OutlierMethod,
) {
  const labels = columns.filter((column) => column && parsed.headers.includes(column))
  const matrix = labels.map((xLabel, rowIndex) =>
    labels.map((yLabel, columnIndex) => {
      if (rowIndex === columnIndex) {
        return 1
      }

      if (metric === 'spearman') {
        return spearmanCorrelation(parsed, xLabel, yLabel, excludeOutliers, outlierMethod)
      }

      return pearsonCorrelation(parsed, xLabel, yLabel, excludeOutliers, outlierMethod)
    }),
  )

  return { labels, matrix }
}

function pearsonFromPairs(pairs: PairSeries[]) {
  if (pairs.length < 2) {
    return null
  }

  const xMean = average(pairs.map((pair) => pair.x))
  const yMean = average(pairs.map((pair) => pair.y))

  let numerator = 0
  let xVariance = 0
  let yVariance = 0

  pairs.forEach((pair) => {
    const dx = pair.x - xMean
    const dy = pair.y - yMean
    numerator += dx * dy
    xVariance += dx * dx
    yVariance += dy * dy
  })

  const denominator = Math.sqrt(xVariance * yVariance)
  return denominator === 0 ? null : numerator / denominator
}

function buildCorrelationInsights(
  pairs: PairSeries[],
  hideOutliers: boolean,
  outlierMethod: OutlierMethod,
): CorrelationInsights | null {
  if (pairs.length < 2) {
    return null
  }

  const visible = hideOutliers ? filterOutlierPairs(pairs, outlierMethod) : { points: pairs, excluded: 0 }
  const duplicate = duplicatePointStats(visible.points)
  const pearsonVisible = pearsonFromPairs(visible.points)

  return {
    sampleSize: pairs.length,
    visibleSize: visible.points.length,
    excluded: visible.excluded,
    pearsonRaw: pearsonFromPairs(pairs),
    pearsonVisible,
    spearmanVisible: spearmanFromPairs(visible.points),
    rSquaredVisible: pearsonVisible === null ? null : pearsonVisible ** 2,
    duplicateGroups: duplicate.duplicateGroups,
    repeatedPoints: duplicate.repeatedPoints,
  }
}

function spearmanFromPairs(pairs: PairSeries[]) {
  if (pairs.length < 2) {
    return null
  }

  const xRanks = rankValues(pairs.map((pair) => pair.x))
  const yRanks = rankValues(pairs.map((pair) => pair.y))

  return pearsonFromPairs(xRanks.map((x, index) => ({ x, y: yRanks[index] })))
}

function rankValues(values: number[]) {
  const entries = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value)
  const ranks = new Array(values.length).fill(0)

  for (let start = 0; start < entries.length; ) {
    let end = start

    while (end + 1 < entries.length && entries[end + 1].value === entries[start].value) {
      end += 1
    }

    const averageRank = (start + end + 2) / 2

    for (let cursor = start; cursor <= end; cursor += 1) {
      ranks[entries[cursor].index] = averageRank
    }

    start = end + 1
  }

  return ranks
}

function duplicatePointStats(pairs: PairSeries[]) {
  const counts = new Map<string, number>()

  pairs.forEach((pair) => {
    const key = `${pair.x}|${pair.y}`
    counts.set(key, (counts.get(key) ?? 0) + 1)
  })

  let duplicateGroups = 0
  let repeatedPoints = 0

  counts.forEach((count) => {
    if (count > 1) {
      duplicateGroups += 1
      repeatedPoints += count
    }
  })

  return { duplicateGroups, repeatedPoints }
}

function formatMetricValue(value: number | null) {
  return value === null ? 'n/a' : value.toFixed(2)
}

function describeCorrelation(value: number | null, mode: 'linear' | 'monotonic') {
  if (value === null) {
    return 'Für diese Auswahl nicht belastbar berechenbar.'
  }

  const strength = Math.abs(value)
  const relation = mode === 'linear' ? 'linearen' : 'monotonen'
  const phrase =
    value > 0 ? `positiven ${relation}` : value < 0 ? `negativen ${relation}` : `keinen ${relation}`

  if (strength < 0.2) {
    return `Belegt praktisch keinen ${relation} Zusammenhang.`
  }

  if (strength < 0.4) {
    return `Belegt einen schwachen ${phrase} Zusammenhang.`
  }

  if (strength < 0.6) {
    return `Belegt einen mittleren ${phrase} Zusammenhang.`
  }

  return `Belegt einen deutlichen ${phrase} Zusammenhang.`
}

function describeRSquared(value: number | null) {
  if (value === null) {
    return 'Kein sinnvoller linearer Erklärungsanteil berechenbar.'
  }

  if (value < 0.1) {
    return 'Der lineare Anteil erklärt kaum Varianz.'
  }

  if (value < 0.3) {
    return 'Der lineare Anteil erklärt nur einen kleinen Teil der Varianz.'
  }

  if (value < 0.5) {
    return 'Der lineare Anteil erklärt einen mittleren Teil der Varianz.'
  }

  return 'Der lineare Anteil erklärt einen deutlichen Teil der Varianz.'
}

function filterOutlierPairs(pairs: PairSeries[], method: OutlierMethod) {
  if (pairs.length < 6) {
    return { points: pairs, excluded: 0 }
  }

  const xValues = pairs.map((pair) => pair.x)
  const yValues = pairs.map((pair) => pair.y)
  const xBounds = method === 'iqr' ? iqrBounds(xValues) : trimmedBounds(xValues)
  const yBounds = method === 'iqr' ? iqrBounds(yValues) : trimmedBounds(yValues)

  const filtered = pairs.filter((pair) => {
    return (
      pair.x >= xBounds.min &&
      pair.x <= xBounds.max &&
      pair.y >= yBounds.min &&
      pair.y <= yBounds.max
    )
  })

  if (filtered.length > 1) {
    return { points: filtered, excluded: pairs.length - filtered.length }
  }

  return { points: pairs, excluded: 0 }
}

function toNumber(value?: string) {
  if (!value) {
    return null
  }

  const cleaned = value
    .trim()
    .replace(/\u00a0/g, '')
    .replace(/[€$£%]/g, '')
    .replace(/\s+/g, '')
    .replace(/[^0-9,.-]/g, '')

  if (!cleaned || cleaned === '-' || cleaned === ',' || cleaned === '.') {
    return null
  }

  let normalized = cleaned

  if (normalized.includes(',') && normalized.includes('.')) {
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      normalized = normalized.replace(/\./g, '').replace(',', '.')
    } else {
      normalized = normalized.replace(/,/g, '')
    }
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.')
  }

  const number = Number(normalized)
  return Number.isFinite(number) ? number : null
}

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length)
}

function formatCorrelation(value: number) {
  return value.toFixed(2)
}

function correlationToColor(value: number | null) {
  if (value === null) {
    return '#eef2ff'
  }

  const clamped = Math.max(-1, Math.min(1, value))
  const hue = clamped >= 0 ? 200 : 14
  const saturation = 88
  const lightness = 94 - Math.abs(clamped) * 42
  return `hsl(${hue} ${saturation}% ${lightness}%)`
}

function CorrelationHeatmapChart({
  labels,
  matrix,
}: {
  labels: string[]
  matrix: Array<Array<number | null>>
}) {
  const cellWidth = 44
  const cellHeight = 22
  const left = 178
  const top = 74
  const width = left + labels.length * cellWidth + 38
  const height = top + labels.length * cellHeight + 34

  return (
    <div className="heatmap-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Korrelations-Heatmap für ausgewählte Kennzahlen">
        {labels.map((rowLabel, row) => (
          <text
            key={`row-label-${rowLabel}`}
            x={left - 10}
            y={top + row * cellHeight + cellHeight / 2 + 4}
            className="heatmap-axis-label"
            textAnchor="end"
          >
            {rowLabel}
          </text>
        ))}

        {labels.map((colLabel, column) => (
          <text
            key={`col-label-${colLabel}`}
            x={left + column * cellWidth + cellWidth / 2}
            y={top - 10}
            className="heatmap-axis-label"
            textAnchor="middle"
            transform={`rotate(-16 ${left + column * cellWidth + cellWidth / 2} ${top - 10})`}
          >
            {colLabel}
          </text>
        ))}

        {matrix.map((rowValues, row) =>
          rowValues.map((value, column) => {
            const x = left + column * cellWidth
            const y = top + row * cellHeight
            return (
              <g key={`cell-${row}-${column}`}>
                <rect
                  x={x}
                  y={y}
                  width={cellWidth - 4}
                  height={cellHeight - 4}
                  rx="8"
                  fill={correlationToColor(value)}
                  stroke="#c9d7e8"
                />
                <text x={x + cellWidth / 2} y={y + cellHeight / 2 + 4} className="heatmap-cell-value" textAnchor="middle">
                  {value === null ? 'n/a' : value.toFixed(2)}
                </text>
              </g>
            )
          }),
        )}
      </svg>
    </div>
  )
}

function ScatterPlot({
  points,
  xLabel,
  yLabel,
  hideOutliers,
  outlierMethod,
  focusCluster,
}: {
  points: PairSeries[]
  xLabel: string
  yLabel: string
  hideOutliers: boolean
  outlierMethod: OutlierMethod
  focusCluster: boolean
}) {
  const width = 920
  const height = 440
  const margin = { top: 22, right: 78, bottom: 70, left: 78 }
  const filtered = hideOutliers ? filterOutlierPairs(points, outlierMethod) : { points, excluded: 0 }
  const basePoints = filtered.points
  const clusterFiltered = focusCluster ? filterClusterPairs(basePoints) : { points: basePoints, excluded: 0 }
  const drawPoints = clusterFiltered.points

  const drawXValues = drawPoints.map((point) => point.x)
  const drawYValues = drawPoints.map((point) => point.y)
  const rawXMin = Math.min(...drawXValues)
  const rawXMax = Math.max(...drawXValues)
  const rawYMin = Math.min(...drawYValues)
  const rawYMax = Math.max(...drawYValues)
  const xDomain = paddedDomain(rawXMin, rawXMax, 0.06)
  const yDomain = boundedYDomain(rawYMin, rawYMax)
  const xTicks = buildTicks(xDomain.min, xDomain.max, 4)
  const yTicks = buildTicks(yDomain.min, yDomain.max, 4)
  const widestYTick = Math.max(...yTicks.map((tick) => formatAxisNumber(tick).length), 1)
  const dynamicLeft = Math.max(margin.left, 64 + widestYTick * 8)
  const layout = {
    top: margin.top,
    right: margin.right,
    bottom: margin.bottom,
    left: dynamicLeft,
  }
  const innerXTicks = xTicks.slice(1, -1)
  const innerYTicks = yTicks.slice(1, -1)
  const regression = linearRegression(drawPoints)
  const plotWidth = width - layout.left - layout.right
  const plotHeight = height - layout.top - layout.bottom
  const clipId = `plot-clip-${xLabel}-${yLabel}`.replace(/[^a-zA-Z0-9_-]/g, '-')
  const yAxisLabelX = Math.max(26, layout.left - 66)

  const scaleX = (value: number) => layout.left + ((value - xDomain.min) / (xDomain.max - xDomain.min || 1)) * plotWidth
  const scaleY = (value: number) => layout.top + plotHeight - ((value - yDomain.min) / (yDomain.max - yDomain.min || 1)) * plotHeight
  const displayPoints = spreadPoints(drawPoints, scaleX, scaleY)

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Vergleich ${xLabel} und ${yLabel}`}>
        <defs>
          <clipPath id={clipId}>
            <rect x={layout.left} y={layout.top} width={plotWidth} height={plotHeight} rx="16" />
          </clipPath>
        </defs>

        <rect x={layout.left} y={layout.top} width={plotWidth} height={plotHeight} rx="16" className="plot-area" />

        {innerYTicks.map((tick) => (
          <line
            key={`y-grid-${tick}`}
            x1={layout.left}
            y1={scaleY(tick)}
            x2={width - layout.right}
            y2={scaleY(tick)}
            className="grid-line"
          />
        ))}

        {innerXTicks.map((tick) => (
          <line
            key={`x-grid-${tick}`}
            x1={scaleX(tick)}
            y1={layout.top}
            x2={scaleX(tick)}
            y2={height - layout.bottom}
            className="grid-line"
          />
        ))}

        <line x1={layout.left} y1={height - layout.bottom} x2={width - layout.right} y2={height - layout.bottom} className="axis-line" />
        <line x1={layout.left} y1={layout.top} x2={layout.left} y2={height - layout.bottom} className="axis-line" />

        <text x={width / 2} y={height - 2} className="chart-title axis-caption">
          {xLabel}
        </text>
        <text
          x={yAxisLabelX}
          y={height / 2}
          className="chart-title axis-caption"
          transform={`rotate(-90 ${yAxisLabelX} ${height / 2})`}
        >
          {yLabel}
        </text>

        {xTicks.map((tick, index) => (
          <g key={`x-tick-${tick}`}>
            <line x1={scaleX(tick)} y1={height - layout.bottom} x2={scaleX(tick)} y2={height - layout.bottom + 8} className="tick-mark" />
            <text
              x={scaleX(tick)}
              y={height - layout.bottom + 28}
              className={`axis-tick ${index === 0 ? 'left' : index === xTicks.length - 1 ? 'right' : 'center'}`}
            >
              {formatAxisNumber(tick)}
            </text>
          </g>
        ))}

        {yTicks.map((tick) => (
          <g key={`y-tick-${tick}`}>
            <line x1={layout.left - 8} y1={scaleY(tick)} x2={layout.left} y2={scaleY(tick)} className="tick-mark" />
            <text x={layout.left - 14} y={scaleY(tick) + 4} className="axis-tick y-tick-label">
              {formatAxisNumber(tick)}
            </text>
          </g>
        ))}

        {regression ? (
          <line
            x1={scaleX(xDomain.min)}
            y1={scaleY(regression.slope * xDomain.min + regression.intercept)}
            x2={scaleX(xDomain.max)}
            y2={scaleY(regression.slope * xDomain.max + regression.intercept)}
            className="trend-line"
            clipPath={`url(#${clipId})`}
          />
        ) : null}

        {displayPoints.map((point, index) => (
          <circle
            key={`${point.x}-${point.y}-${index}`}
            cx={point.cx}
            cy={point.cy}
            r="6"
            className="scatter-point"
            clipPath={`url(#${clipId})`}
          />
        ))}
      </svg>
    </div>
  )
}

function BubbleMetricPlot({
  points,
  xLabel,
  yLabel,
  zLabel,
}: {
  points: TripleSeriesPoint[]
  xLabel: string
  yLabel: string
  zLabel: string
}) {
  const width = 920
  const height = 440
  const margin = { top: 22, right: 78, bottom: 70, left: 78 }

  const xValues = points.map((point) => point.x)
  const yValues = points.map((point) => point.y)
  const zValues = points.map((point) => point.z)

  const xDomain = paddedDomain(Math.min(...xValues), Math.max(...xValues), 0.06)
  const yDomain = boundedYDomain(Math.min(...yValues), Math.max(...yValues))
  const xTicks = buildTicks(xDomain.min, xDomain.max, 4)
  const yTicks = buildTicks(yDomain.min, yDomain.max, 4)

  const widestYTick = Math.max(...yTicks.map((tick) => formatAxisNumber(tick).length), 1)
  const dynamicLeft = Math.max(margin.left, 64 + widestYTick * 8)
  const layout = {
    top: margin.top,
    right: margin.right,
    bottom: margin.bottom,
    left: dynamicLeft,
  }

  const plotWidth = width - layout.left - layout.right
  const plotHeight = height - layout.top - layout.bottom
  const yAxisLabelX = Math.max(26, layout.left - 66)
  const zMin = Math.min(...zValues)
  const zMax = Math.max(...zValues)

  const scaleX = (value: number) => layout.left + ((value - xDomain.min) / (xDomain.max - xDomain.min || 1)) * plotWidth
  const scaleY = (value: number) => layout.top + plotHeight - ((value - yDomain.min) / (yDomain.max - yDomain.min || 1)) * plotHeight
  const radiusFor = (value: number) => {
    const ratio = (value - zMin) / (zMax - zMin || 1)
    return 5 + ratio * 11
  }
  const displayPoints = spreadTriplePoints(points, scaleX, scaleY, radiusFor)

  const innerXTicks = xTicks.slice(1, -1)
  const innerYTicks = yTicks.slice(1, -1)

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`3-Kennzahlen-Plot: ${xLabel}, ${yLabel}, ${zLabel}`}>
        <rect x={layout.left} y={layout.top} width={plotWidth} height={plotHeight} rx="16" className="plot-area" />

        {innerYTicks.map((tick) => (
          <line
            key={`triple-y-grid-${tick}`}
            x1={layout.left}
            y1={scaleY(tick)}
            x2={width - layout.right}
            y2={scaleY(tick)}
            className="grid-line"
          />
        ))}

        {innerXTicks.map((tick) => (
          <line
            key={`triple-x-grid-${tick}`}
            x1={scaleX(tick)}
            y1={layout.top}
            x2={scaleX(tick)}
            y2={height - layout.bottom}
            className="grid-line"
          />
        ))}

        <line x1={layout.left} y1={height - layout.bottom} x2={width - layout.right} y2={height - layout.bottom} className="axis-line" />
        <line x1={layout.left} y1={layout.top} x2={layout.left} y2={height - layout.bottom} className="axis-line" />

        <text x={width / 2} y={height - 2} className="chart-title axis-caption">
          {xLabel}
        </text>
        <text
          x={yAxisLabelX}
          y={height / 2}
          className="chart-title axis-caption"
          transform={`rotate(-90 ${yAxisLabelX} ${height / 2})`}
        >
          {yLabel}
        </text>

        {xTicks.map((tick, index) => (
          <g key={`triple-x-tick-${tick}`}>
            <line x1={scaleX(tick)} y1={height - layout.bottom} x2={scaleX(tick)} y2={height - layout.bottom + 8} className="tick-mark" />
            <text
              x={scaleX(tick)}
              y={height - layout.bottom + 28}
              className={`axis-tick ${index === 0 ? 'left' : index === xTicks.length - 1 ? 'right' : 'center'}`}
            >
              {formatAxisNumber(tick)}
            </text>
          </g>
        ))}

        {yTicks.map((tick) => (
          <g key={`triple-y-tick-${tick}`}>
            <line x1={layout.left - 8} y1={scaleY(tick)} x2={layout.left} y2={scaleY(tick)} className="tick-mark" />
            <text x={layout.left - 14} y={scaleY(tick) + 4} className="axis-tick y-tick-label">
              {formatAxisNumber(tick)}
            </text>
          </g>
        ))}

        {displayPoints.map((point, index) => (
          <circle
            key={`triple-point-${index}-${point.x}-${point.y}-${point.z}`}
            cx={point.cx}
            cy={point.cy}
            r={point.r}
            className="triple-point"
          />
        ))}

        <text x={width - layout.right} y={layout.top - 7} className="triple-legend">
          Blasengröße = {zLabel}
        </text>
      </svg>
    </div>
  )
}

function paddedDomain(min: number, max: number, paddingRatio: number) {
  if (min === max) {
    const offset = Math.max(1, Math.abs(min) * 0.1)
    return { min: min - offset, max: max + offset }
  }

  const span = max - min
  return {
    min: min - span * paddingRatio,
    max: max + span * paddingRatio,
  }
}

function boundedYDomain(min: number, max: number) {
  const padded = paddedDomain(min, max, 0.08)

  return {
    min: 1,
    max: Math.max(1.5, padded.max),
  }
}

function buildTicks(min: number, max: number, steps: number) {
  if (steps < 2) {
    return [min, max]
  }

  const span = max - min || 1
  const rawStep = span / (steps - 1)
  const magnitude = 10 ** Math.floor(Math.log10(rawStep))
  const normalized = rawStep / magnitude
  const niceStep =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10
  const step = niceStep * magnitude
  const start = Math.floor(min / step) * step
  const end = Math.ceil(max / step) * step
  const ticks: number[] = []

  for (let value = start; value <= end + step * 0.5; value += step) {
    ticks.push(Number(value.toFixed(10)))
  }

  const visibleTicks = ticks.filter((tick) => tick >= min && tick <= max)

  return visibleTicks.length >= 2 ? visibleTicks : ticks
}

function formatAxisNumber(value: number) {
  return new Intl.NumberFormat('de-DE', {
    maximumFractionDigits: Math.abs(value) < 10 ? 1 : 0,
  }).format(value)
}

function spreadPoints(
  points: PairSeries[],
  scaleX: (value: number) => number,
  scaleY: (value: number) => number,
) {
  const groups = new Map<string, PairSeries[]>()

  points.forEach((point) => {
    const key = `${point.x}|${point.y}`
    const group = groups.get(key)

    if (group) {
      group.push(point)
    } else {
      groups.set(key, [point])
    }
  })

  return Array.from(groups.values()).flatMap((group) => {
    const baseX = scaleX(group[0].x)
    const baseY = scaleY(group[0].y)
    const columns = Math.ceil(Math.sqrt(group.length))
    const rows = Math.ceil(group.length / columns)

    return group.map((point, index) => {
      const column = index % columns
      const row = Math.floor(index / columns)
      const offsetX = group.length > 1 ? (column - (columns - 1) / 2) * 5.5 : 0
      const offsetY = group.length > 1 ? (row - (rows - 1) / 2) * 5.5 : 0

      return {
        ...point,
        cx: baseX + offsetX,
        cy: baseY + offsetY,
      }
    })
  })
}

function spreadTriplePoints(
  points: TripleSeriesPoint[],
  scaleX: (value: number) => number,
  scaleY: (value: number) => number,
  radiusFor: (value: number) => number,
) {
  const groups = new Map<string, TripleSeriesPoint[]>()

  points.forEach((point) => {
    const key = `${point.x}|${point.y}`
    const group = groups.get(key)

    if (group) {
      group.push(point)
    } else {
      groups.set(key, [point])
    }
  })

  return Array.from(groups.values()).flatMap((group) => {
    const baseX = scaleX(group[0].x)
    const baseY = scaleY(group[0].y)
    const groupRadii = group.map((point) => radiusFor(point.z))
    const maxRadius = Math.max(...groupRadii)
    const spacing = Math.max(7, maxRadius * 1.05)
    const columns = Math.ceil(Math.sqrt(group.length))
    const rows = Math.ceil(group.length / columns)

    return group.map((point, index) => {
      const column = index % columns
      const row = Math.floor(index / columns)
      const offsetX = group.length > 1 ? (column - (columns - 1) / 2) * spacing : 0
      const offsetY = group.length > 1 ? (row - (rows - 1) / 2) * spacing : 0

      return {
        ...point,
        cx: baseX + offsetX,
        cy: baseY + offsetY,
        r: radiusFor(point.z),
      }
    })
  })
}

function linearRegression(points: PairSeries[]): Regression | null {
  if (points.length < 2) {
    return null
  }

  const xMean = average(points.map((point) => point.x))
  const yMean = average(points.map((point) => point.y))

  let numerator = 0
  let denominator = 0

  points.forEach((point) => {
    const dx = point.x - xMean
    numerator += dx * (point.y - yMean)
    denominator += dx * dx
  })

  if (denominator === 0) {
    return null
  }

  const slope = numerator / denominator
  const intercept = yMean - slope * xMean

  return { slope, intercept }
}

function filterClusterPairs(pairs: PairSeries[]) {
  if (pairs.length < 8) {
    return { points: pairs, excluded: 0 }
  }

  const xBounds = densestBounds(pairs.map((pair) => pair.x), 0.7)
  const yBounds = densestBounds(pairs.map((pair) => pair.y), 0.7)

  const focused = pairs.filter((pair) => {
    return (
      pair.x >= xBounds.min &&
      pair.x <= xBounds.max &&
      pair.y >= yBounds.min &&
      pair.y <= yBounds.max
    )
  })

  if (focused.length > 1) {
    return { points: focused, excluded: pairs.length - focused.length }
  }

  return { points: pairs, excluded: 0 }
}

function densestBounds(values: number[], keepShare: number) {
  const sorted = [...values].sort((a, b) => a - b)
  const windowSize = Math.max(2, Math.floor(sorted.length * keepShare))

  let bestStart = 0
  let bestEnd = windowSize - 1
  let smallestWidth = sorted[bestEnd] - sorted[bestStart]

  for (let start = 1; start + windowSize - 1 < sorted.length; start += 1) {
    const end = start + windowSize - 1
    const width = sorted[end] - sorted[start]

    if (width < smallestWidth) {
      smallestWidth = width
      bestStart = start
      bestEnd = end
    }
  }

  return {
    min: sorted[bestStart],
    max: sorted[bestEnd],
  }
}

function fullBounds(values: number[]) {
  return {
    min: Math.min(...values),
    max: Math.max(...values),
  }
}

function trimmedBounds(values: number[]) {
  if (values.length < 6) {
    return fullBounds(values)
  }

  const min = quantile(values, 0.05)
  const max = quantile(values, 0.95)

  if (min === max) {
    return fullBounds(values)
  }

  return { min, max }
}

function iqrBounds(values: number[]) {
  const q1 = quantile(values, 0.25)
  const q3 = quantile(values, 0.75)
  const iqr = q3 - q1

  if (iqr === 0) {
    return fullBounds(values)
  }

  return {
    min: q1 - 1.5 * iqr,
    max: q3 + 1.5 * iqr,
  }
}

function quantile(values: number[], q: number) {
  const sorted = [...values].sort((left, right) => left - right)
  const position = (sorted.length - 1) * q
  const base = Math.floor(position)
  const rest = position - base

  if (sorted[base + 1] === undefined) {
    return sorted[base]
  }

  return sorted[base] + rest * (sorted[base + 1] - sorted[base])
}

function loadStoredText(key: string, fallback: string) {
  if (typeof window === 'undefined') {
    return fallback
  }

  const value = window.localStorage.getItem(key)
  return value ?? fallback
}

function loadStoredBoolean(key: string, fallback: boolean) {
  const value = loadStoredText(key, String(fallback))
  return value === 'true'
}

function loadStoredOutlierMethod(): OutlierMethod {
  const value = loadStoredText(STORAGE_KEYS.outlierMethod, 'trim')
  return value === 'iqr' ? 'iqr' : 'trim'
}

function loadStoredTripleChartMode(): TripleChartMode {
  const value = loadStoredText(STORAGE_KEYS.tripleChartMode, 'color')
  if (value === 'bubble' || value === 'pairgrid') {
    return value
  }

  return 'color'
}

function loadStoredBoxplotTopTrim(): number {
  const value = Number(loadStoredText(STORAGE_KEYS.boxplotTopTrim, '0'))
  const allowed = [0, 1, 2, 3, 5]
  return allowed.includes(value) ? value : 0
}

function saveStoredValue(key: string, value: string) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(key, value)
}

function ColorMetricPlot({
  points,
  xLabel,
  yLabel,
  zLabel,
}: {
  points: TripleSeriesPoint[]
  xLabel: string
  yLabel: string
  zLabel: string
}) {
  const width = 920
  const height = 440
  const margin = { top: 22, right: 78, bottom: 70, left: 78 }

  const xValues = points.map((point) => point.x)
  const yValues = points.map((point) => point.y)
  const zValues = points.map((point) => point.z)

  const xDomain = paddedDomain(Math.min(...xValues), Math.max(...xValues), 0.06)
  const yDomain = boundedYDomain(Math.min(...yValues), Math.max(...yValues))
  const xTicks = buildTicks(xDomain.min, xDomain.max, 4)
  const yTicks = buildTicks(yDomain.min, yDomain.max, 4)

  const widestYTick = Math.max(...yTicks.map((tick) => formatAxisNumber(tick).length), 1)
  const dynamicLeft = Math.max(margin.left, 64 + widestYTick * 8)
  const layout = {
    top: margin.top,
    right: margin.right,
    bottom: margin.bottom,
    left: dynamicLeft,
  }

  const plotWidth = width - layout.left - layout.right
  const plotHeight = height - layout.top - layout.bottom
  const yAxisLabelX = Math.max(26, layout.left - 66)
  const innerXTicks = xTicks.slice(1, -1)
  const innerYTicks = yTicks.slice(1, -1)

  const scaleX = (value: number) => layout.left + ((value - xDomain.min) / (xDomain.max - xDomain.min || 1)) * plotWidth
  const scaleY = (value: number) => layout.top + plotHeight - ((value - yDomain.min) / (yDomain.max - yDomain.min || 1)) * plotHeight

  const zMin = Math.min(...zValues)
  const zMax = Math.max(...zValues)
  const displayPoints = spreadTriplePoints(points, scaleX, scaleY, () => 6.5)
  const legendId = `triple-gradient-${xLabel}-${yLabel}-${zLabel}`.replace(/[^a-zA-Z0-9_-]/g, '-')

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Farb-Scatter-Plot: ${xLabel}, ${yLabel}, ${zLabel}`}>
        <defs>
          <linearGradient id={legendId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={colorForZ(zMin, zMin, zMax)} />
            <stop offset="50%" stopColor={colorForZ((zMin + zMax) / 2, zMin, zMax)} />
            <stop offset="100%" stopColor={colorForZ(zMax, zMin, zMax)} />
          </linearGradient>
        </defs>

        <rect x={layout.left} y={layout.top} width={plotWidth} height={plotHeight} rx="16" className="plot-area" />

        {innerYTicks.map((tick) => (
          <line
            key={`hex-y-grid-${tick}`}
            x1={layout.left}
            y1={scaleY(tick)}
            x2={width - layout.right}
            y2={scaleY(tick)}
            className="grid-line"
          />
        ))}

        {innerXTicks.map((tick) => (
          <line
            key={`hex-x-grid-${tick}`}
            x1={scaleX(tick)}
            y1={layout.top}
            x2={scaleX(tick)}
            y2={height - layout.bottom}
            className="grid-line"
          />
        ))}

        <line x1={layout.left} y1={height - layout.bottom} x2={width - layout.right} y2={height - layout.bottom} className="axis-line" />
        <line x1={layout.left} y1={layout.top} x2={layout.left} y2={height - layout.bottom} className="axis-line" />

        <text x={width / 2} y={height - 2} className="chart-title axis-caption">
          {xLabel}
        </text>
        <text
          x={yAxisLabelX}
          y={height / 2}
          className="chart-title axis-caption"
          transform={`rotate(-90 ${yAxisLabelX} ${height / 2})`}
        >
          {yLabel}
        </text>

        {xTicks.map((tick, index) => (
          <g key={`hex-x-tick-${tick}`}>
            <line x1={scaleX(tick)} y1={height - layout.bottom} x2={scaleX(tick)} y2={height - layout.bottom + 8} className="tick-mark" />
            <text
              x={scaleX(tick)}
              y={height - layout.bottom + 28}
              className={`axis-tick ${index === 0 ? 'left' : index === xTicks.length - 1 ? 'right' : 'center'}`}
            >
              {formatAxisNumber(tick)}
            </text>
          </g>
        ))}

        {yTicks.map((tick) => (
          <g key={`hex-y-tick-${tick}`}>
            <line x1={layout.left - 8} y1={scaleY(tick)} x2={layout.left} y2={scaleY(tick)} className="tick-mark" />
            <text x={layout.left - 14} y={scaleY(tick) + 4} className="axis-tick y-tick-label">
              {formatAxisNumber(tick)}
            </text>
          </g>
        ))}

        {displayPoints.map((point, index) => (
          <circle
            key={`color-point-${index}-${point.x}-${point.y}-${point.z}`}
            cx={point.cx}
            cy={point.cy}
            r="6.5"
            className="metric-point"
            fill={colorForZ(point.z, zMin, zMax)}
          />
        ))}

        <rect
          x={width - layout.right - 170}
          y={layout.top - 16}
          width="170"
          height="8"
          rx="4"
          fill={`url(#${legendId})`}
          className="metric-legend-bar"
        />
        <text x={width - layout.right - 172} y={layout.top - 21} className="metric-legend-value metric-legend-value-left">
          {formatAxisNumber(zMin)}
        </text>
        <text x={width - layout.right + 2} y={layout.top - 21} className="metric-legend-value metric-legend-value-right">
          {formatAxisNumber(zMax)}
        </text>

        <text x={width - layout.right} y={layout.top - 7} className="triple-legend">
          Farbe = {zLabel}
        </text>
      </svg>
    </div>
  )
}

function TriplePairGrid({
  points,
  xLabel,
  yLabel,
  zLabel,
}: {
  points: TripleSeriesPoint[]
  xLabel: string
  yLabel: string
  zLabel: string
}) {
  const xy = points.map((point) => ({ x: point.x, y: point.y }))
  const xz = points.map((point) => ({ x: point.x, y: point.z }))
  const yz = points.map((point) => ({ x: point.y, y: point.z }))

  return (
    <div className="pair-grid-wrap">
      <MiniPairPlot points={xy} xLabel={xLabel} yLabel={yLabel} title={`${xLabel} ↔ ${yLabel}`} />
      <MiniPairPlot points={xz} xLabel={xLabel} yLabel={zLabel} title={`${xLabel} ↔ ${zLabel}`} />
      <MiniPairPlot points={yz} xLabel={yLabel} yLabel={zLabel} title={`${yLabel} ↔ ${zLabel}`} />
    </div>
  )
}

function MiniPairPlot({
  points,
  xLabel,
  yLabel,
  title,
}: {
  points: PairSeries[]
  xLabel: string
  yLabel: string
  title: string
}) {
  const width = 360
  const height = 250
  const margin = { top: 26, right: 18, bottom: 44, left: 52 }

  const xValues = points.map((point) => point.x)
  const yValues = points.map((point) => point.y)
  const xDomain = paddedDomain(Math.min(...xValues), Math.max(...xValues), 0.08)
  const yDomain = paddedDomain(Math.min(...yValues), Math.max(...yValues), 0.1)
  const xTicks = buildTicks(xDomain.min, xDomain.max, 4)
  const yTicks = buildTicks(yDomain.min, yDomain.max, 4)
  const regression = linearRegression(points)

  const plotWidth = width - margin.left - margin.right
  const plotHeight = height - margin.top - margin.bottom
  const scaleX = (value: number) => margin.left + ((value - xDomain.min) / (xDomain.max - xDomain.min || 1)) * plotWidth
  const scaleY = (value: number) => margin.top + plotHeight - ((value - yDomain.min) / (yDomain.max - yDomain.min || 1)) * plotHeight
  const displayPoints = spreadPoints(points, scaleX, scaleY)

  return (
    <article className="pair-mini-card">
      <h3>{title}</h3>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Paarvergleich ${title}`}>
        <rect x={margin.left} y={margin.top} width={plotWidth} height={plotHeight} rx="10" className="plot-area" />

        {yTicks.slice(1, -1).map((tick) => (
          <line
            key={`mini-y-grid-${title}-${tick}`}
            x1={margin.left}
            y1={scaleY(tick)}
            x2={width - margin.right}
            y2={scaleY(tick)}
            className="grid-line"
          />
        ))}

        {xTicks.slice(1, -1).map((tick) => (
          <line
            key={`mini-x-grid-${title}-${tick}`}
            x1={scaleX(tick)}
            y1={margin.top}
            x2={scaleX(tick)}
            y2={height - margin.bottom}
            className="grid-line"
          />
        ))}

        <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} className="axis-line" />
        <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} className="axis-line" />

        {regression ? (
          <line
            x1={scaleX(xDomain.min)}
            y1={scaleY(regression.slope * xDomain.min + regression.intercept)}
            x2={scaleX(xDomain.max)}
            y2={scaleY(regression.slope * xDomain.max + regression.intercept)}
            className="trend-line"
          />
        ) : null}

        {displayPoints.map((point, index) => (
          <circle key={`mini-point-${title}-${index}`} cx={point.cx} cy={point.cy} r="4.5" className="scatter-point" />
        ))}

        <text x={width / 2} y={height - 8} className="mini-axis-label">
          {xLabel}
        </text>
        <text x={16} y={height / 2} className="mini-axis-label" transform={`rotate(-90 16 ${height / 2})`}>
          {yLabel}
        </text>
      </svg>
    </article>
  )
}

function colorForZ(value: number, min: number, max: number) {
  const ratio = Math.max(0, Math.min(1, (value - min) / (max - min || 1)))
  const hue = 215 - ratio * 205
  return `hsl(${hue} 78% 50%)`
}

function countColumnDistribution(parsed: ParsedTable, columnName: string): StatusBar[] {
  const column = parsed.headers.find((h) => h === columnName)

  if (!column) {
    return []
  }

  const counts = new Map<string, number>()
  const colorMap = new Map<string, string>()

  const colorPalette: { [key: string]: string } = {
    'growth': '#10b981',
    'active': '#3b82f6',
    'struggling': '#f97316',
    'failed': '#ef4444',
    'bootstrap': '#06b6d4',
    'erwachsen': '#8b5cf6',
    'outlier': '#ec4899',
    'erfolgreich': '#10b981',
    'erfolg': '#10b981',
    'insolvent': '#ef4444',
    'insolvenz': '#ef4444',
    'gefloppt': '#f97316',
  }

  parsed.rows.forEach((row) => {
    const value = (row[column] || '').trim().toLowerCase()
    if (value) {
      counts.set(value, (counts.get(value) || 0) + 1)
      if (!colorMap.has(value)) {
        const color = colorPalette[value] || '#2563eb'
        colorMap.set(value, color)
      }
    }
  })

  return Array.from(counts.entries())
    .map(([label, count]) => ({
      label: label.charAt(0).toUpperCase() + label.slice(1),
      count,
      color: colorMap.get(label.toLowerCase()) || '#2563eb',
    }))
    .sort((a, b) => b.count - a.count)
}

function StatusDistributionChart({ data }: { data: StatusBar[] }) {
  const width = 920
  const height = 500
  const margin = { top: 40, right: 60, bottom: 80, left: 200 }

  const plotWidth = width - margin.left - margin.right
  const plotHeight = height - margin.top - margin.bottom
  const barHeight = plotHeight / data.length
  const barChartHeight = barHeight * 0.75

  const maxCount = Math.max(...data.map((d) => d.count), 1)
  
  // Generate smart tick intervals
  let tickInterval = 1
  if (maxCount > 20) tickInterval = 5
  if (maxCount > 50) tickInterval = 10
  if (maxCount > 100) tickInterval = 20

  const ticks = Array.from(
    { length: Math.ceil(maxCount / tickInterval) + 1 },
    (_, i) => i * tickInterval
  ).filter((tick) => tick <= maxCount)

  const scaleValue = (value: number) => (value / maxCount) * plotWidth

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="status-chart-svg" role="img" aria-label="Bar chart showing startup status distribution">
      {/* Grid lines */}
      {ticks.map((tick) => (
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

      {/* Axes */}
      <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} className="axis-line" />
      <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} className="axis-line" />

      {/* Bars */}
      {data.map((item, index) => {
        const yPosition = margin.top + index * barHeight + (barHeight - barChartHeight) / 2

        return (
          <g key={item.label}>
            <rect
              x={margin.left}
              y={yPosition}
              width={scaleValue(item.count)}
              height={barChartHeight}
              className="status-bar"
              fill={item.color}
              opacity="0.85"
            />
            <text
              x={margin.left + scaleValue(item.count) - 12}
              y={yPosition + barChartHeight / 2 + 5}
              className="status-bar-label"
              textAnchor="end"
            >
              {item.count}
            </text>
            <text x={margin.left - 14} y={yPosition + barChartHeight / 2 + 5} className="status-label" textAnchor="end">
              {item.label}
            </text>
          </g>
        )
      })}

      {/* X-axis label */}
      <text x={width / 2} y={height - 20} className="chart-title axis-caption">
        Anzahl Startups
      </text>
    </svg>
  )
}

function computeBoxplotQuartiles(table: ParsedTable, columnName: string, topTrimCount: number): BoxplotQuartiles {
  const rawValues = table.rows
    .map((row) => toNumber(row[columnName]))
    .filter((n): n is number => n !== null)
    .sort((a, b) => a - b)

  if (rawValues.length === 0) {
    return { min: 0, q1: 0, median: 0, q3: 0, max: 0, outliers: [] }
  }

  const safeTopTrim = Math.max(0, Math.min(topTrimCount, Math.max(rawValues.length - 2, 0)))
  const values = safeTopTrim > 0 ? rawValues.slice(0, rawValues.length - safeTopTrim) : rawValues

  const min = values[0]
  const max = values[values.length - 1]

  const getQuartile = (data: number[], percentile: number): number => {
    const index = (percentile / 100) * (data.length - 1)
    const lower = Math.floor(index)
    const upper = Math.ceil(index)
    const weight = index - lower

    if (lower === upper) return data[lower]
    return data[lower] * (1 - weight) + data[upper] * weight
  }

  const q1 = getQuartile(values, 25)
  const median = getQuartile(values, 50)
  const q3 = getQuartile(values, 75)

  const iqr = q3 - q1
  const lowerBound = q1 - 1.5 * iqr
  const upperBound = q3 + 1.5 * iqr

  const outliers = values.filter((v) => v < lowerBound || v > upperBound)

  return { min, q1, median, q3, max, outliers }
}

function BoxplotChart({
  data,
  label,
  marker,
}: {
  data: BoxplotQuartiles
  label: string
  marker: BoxplotMarker | null
}) {
  const width = 920
  const height = 390
  const padding = 50
  const plotWidth = width - 2 * padding
  const boxHeight = 80

  const markerValues = marker ? [marker.value] : []
  const allValues = [data.min, data.q1, data.median, data.q3, data.max, ...data.outliers, ...markerValues]
  const minValue = Math.min(...allValues)
  const maxValue = Math.max(...allValues)
  const valueRange = maxValue - minValue || 1
  const scale = plotWidth / valueRange

  const scaleX = (value: number): number => padding + (value - minValue) * scale
  const centerY = height / 2 + 30
  const boxTop = centerY - boxHeight / 2

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Boxplot: ${label}`} className="boxplot-svg">
      {/* Whiskers line */}
      <line
        x1={scaleX(data.min)}
        y1={centerY}
        x2={scaleX(data.max)}
        y2={centerY}
        className="boxplot-whisker"
        strokeWidth="2"
        stroke="#666"
      />

      {/* Min/Max caps */}
      <line
        x1={scaleX(data.min)}
        y1={centerY - 18}
        x2={scaleX(data.min)}
        y2={centerY + 18}
        className="boxplot-cap"
        strokeWidth="2"
        stroke="#666"
      />
      <line
        x1={scaleX(data.max)}
        y1={centerY - 18}
        x2={scaleX(data.max)}
        y2={centerY + 18}
        className="boxplot-cap"
        strokeWidth="2"
        stroke="#666"
      />

      {/* Box (IQR) */}
      <rect
        x={scaleX(data.q1)}
        y={centerY - boxHeight / 2}
        width={Math.max(scaleX(data.q3) - scaleX(data.q1), 2)}
        height={boxHeight}
        className="boxplot-box"
        fill="#4A90E2"
        fillOpacity="0.25"
        stroke="#2E5C8A"
        strokeWidth="2"
      />

      {/* Median line */}
      <line
        x1={scaleX(data.median)}
        y1={centerY - boxHeight / 2}
        x2={scaleX(data.median)}
        y2={centerY + boxHeight / 2}
        className="boxplot-median"
        strokeWidth="3"
        stroke="#E74C3C"
      />

      {/* Outliers as circles */}
      {data.outliers.map((outlier, index) => (
        <circle
          key={`outlier-${index}`}
          cx={scaleX(outlier)}
          cy={centerY}
          r="5"
          className="boxplot-outlier"
          fill="#E74C3C"
          fillOpacity="0.8"
        />
      ))}

      {/* Highlight marker for a reference startup */}
      {marker ? (
        <g className="boxplot-pin-group">
          <text
            x={scaleX(marker.value)}
            y={boxTop - 122}
            textAnchor="middle"
            className="boxplot-pin-label"
          >
            {marker.label} ({marker.value.toFixed(1)})
          </text>
          <line
            x1={scaleX(marker.value)}
            y1={boxTop - 60}
            x2={scaleX(marker.value)}
            y2={boxTop - 16}
            className="boxplot-pin-stem"
          />
          <circle
            cx={scaleX(marker.value)}
            cy={boxTop - 72}
            r="17"
            className="boxplot-pin-head"
          />
        </g>
      ) : null}

      {/* Only show key labels: Min, Median, Max */}
      {[
        { value: data.min, label: 'Min', offset: 0 },
        { value: data.median, label: 'Median', offset: 1 },
        { value: data.max, label: 'Max', offset: 0 },
      ].map((tick) => {
        const isAbove = tick.offset === 1
        return (
          <g key={`tick-${tick.label}`}>
            <text
              x={scaleX(tick.value)}
              y={isAbove ? centerY - boxHeight / 2 - 20 : centerY + boxHeight / 2 + 35}
              className="axis-label"
              textAnchor="middle"
              fontSize="13"
              fontWeight="500"
              fill="#333"
            >
              {tick.label}
            </text>
            <text
              x={scaleX(tick.value)}
              y={isAbove ? centerY - boxHeight / 2 - 6 : centerY + boxHeight / 2 + 49}
              className="axis-value"
              textAnchor="middle"
              fontSize="12"
              fill="#666"
            >
              {tick.value.toFixed(1)}
            </text>
          </g>
        )
      })}

    </svg>
  )
}

export default App
