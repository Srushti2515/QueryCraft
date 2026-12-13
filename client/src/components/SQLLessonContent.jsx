function DataTable({ table, theme }) {
  return (
    <div className={`overflow-x-auto rounded-lg border ${theme.border}`}>
      <table className="w-full border-collapse text-left text-xs">
        <thead className={theme.surfaceAlt}>
          <tr>
            {table.columns.map((column) => (
              <th key={column.name} className={`border-b px-3 py-2 font-semibold ${theme.border} ${theme.text}`}>
                <span>{column.name}</span>
                <span className={`ml-2 font-normal ${theme.muted}`}>{column.type}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={`${rowIndex}-${cellIndex}`} className={`border-b px-3 py-2 ${theme.border} ${theme.muted}`}>
                  {cell === null ? 'NULL' : String(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function OutputTable({ output, theme }) {
  if (!output?.columns?.length) return null
  return (
    <div className={`overflow-x-auto rounded-lg border ${theme.border}`}>
      <table className="w-full border-collapse text-left text-xs">
        <thead className={theme.surfaceAlt}>
          <tr>
            {output.columns.map((column) => (
              <th key={column} className={`border-b px-3 py-2 font-semibold ${theme.border} ${theme.text}`}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {output.rows?.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={`${rowIndex}-${cellIndex}`} className={`border-b px-3 py-2 ${theme.border} ${theme.muted}`}>
                  {cell === null ? 'NULL' : String(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function SQLLessonContent({ lesson, sampleTables = [], theme }) {
  if (!lesson) return null
  const requestedTables = lesson.sampleTableNames || []
  const tables = requestedTables.length
    ? sampleTables.filter((table) => requestedTables.includes(table.name))
    : sampleTables

  return (
    <div className="space-y-6">
      <section>
        {lesson.introduction && (
          <p className={`text-sm leading-6 ${theme.text}`}>{lesson.introduction}</p>
        )}
        {lesson.explanation && (
          <p className={`mt-3 text-sm leading-6 ${theme.muted}`}>{lesson.explanation}</p>
        )}
      </section>

      {lesson.conceptDiagram && (
        <section>
          <h3 className={`mb-2 text-sm font-semibold ${theme.text}`}>Concept map</h3>
          <pre className="overflow-x-auto rounded-lg bg-[#102733] p-4 text-xs leading-6 text-[#DCEAF0]">
            <code>{lesson.conceptDiagram}</code>
          </pre>
        </section>
      )}

      {tables.length > 0 && (
        <section>
          <h3 className={`mb-3 text-sm font-semibold ${theme.text}`}>Sample input tables</h3>
          <div className="space-y-4">
            {tables.map((table) => (
              <div key={table.name}>
                <p className={`mb-2 text-xs font-medium ${theme.muted}`}>{table.name} — {table.description}</p>
                <DataTable table={table} theme={theme} />
              </div>
            ))}
          </div>
        </section>
      )}

      {lesson.syntax && (
        <section>
          <h3 className={`mb-2 text-sm font-semibold ${theme.text}`}>Syntax</h3>
          <pre className="overflow-x-auto rounded-lg bg-[#102733] p-4 text-xs leading-6 text-[#DCEAF0]">
            <code>{lesson.syntax}</code>
          </pre>
        </section>
      )}

      {(lesson.examples || []).map((example, index) => (
        <section key={`${example.title}-${index}`} className={`rounded-xl border ${theme.border} p-4 sm:p-5`}>
          <h3 className={`text-sm font-semibold ${theme.text}`}>{example.title || `Example ${index + 1}`}</h3>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-[#102733] p-4 text-xs leading-6 text-[#DCEAF0]">
            <code>{example.query}</code>
          </pre>
          {example.steps?.length > 0 && (
            <div className="mt-4">
              <h4 className={`mb-2 text-xs font-semibold ${theme.text}`}>Step by step</h4>
              <ol className={`list-decimal space-y-1 pl-5 text-xs leading-5 ${theme.muted}`}>
                {example.steps.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}
              </ol>
            </div>
          )}
          {example.output?.columns && (
            <div className="mt-4">
              <h4 className={`mb-2 text-xs font-semibold ${theme.text}`}>Expected output</h4>
              <OutputTable output={example.output} theme={theme} />
            </div>
          )}
        </section>
      ))}

      {lesson.realWorldUseCase && (
        <section className={`rounded-lg border ${theme.border} ${theme.surfaceAlt} p-4`}>
          <h3 className={`text-xs font-semibold ${theme.text}`}>Real-world application</h3>
          <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>{lesson.realWorldUseCase}</p>
        </section>
      )}

      {lesson.commonMistakes?.length > 0 && (
        <section>
          <h3 className={`mb-3 text-sm font-semibold ${theme.text}`}>Common mistakes and corrections</h3>
          <div className="space-y-3">
            {lesson.commonMistakes.map((item, index) => (
              <div key={index} className={`rounded-lg border ${theme.border} p-4`}>
                <p className="text-xs font-medium text-rose-500">Mistake: {item.mistake}</p>
                <p className={`mt-2 text-xs leading-5 ${theme.muted}`}>Correction: {item.correction}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {lesson.practiceExercises?.length > 0 && (
        <section className={`rounded-lg border ${theme.border} p-4`}>
          <h3 className={`text-sm font-semibold ${theme.text}`}>Practice exercises</h3>
          <ol className={`mt-3 list-decimal space-y-2 pl-5 text-xs leading-5 ${theme.muted}`}>
            {lesson.practiceExercises.map((exercise, index) => <li key={index}>{exercise}</li>)}
          </ol>
        </section>
      )}

      {lesson.tip && (
        <p className={`border-l-2 border-[#2F8D85] pl-3 text-xs leading-5 ${theme.muted}`}>
          Tip: {lesson.tip}
        </p>
      )}
    </div>
  )
}
