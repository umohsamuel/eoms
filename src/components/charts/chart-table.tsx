type Props = { caption: string; head: string[]; rows: (string | number)[][] };

/** The numbers behind a chart, for anyone who would rather read than compare lengths. */
export function ChartTable({ caption, head, rows }: Props) {
  return (
    <details className="chart-table">
      <summary>Show as a table</summary>
      {/* On a very narrow screen this scrolls, which has to work from the keyboard too. */}
      <div role="group" aria-label={caption} tabIndex={0} className="overflow-x-auto">
        <table>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {head.map((name) => (
                <th key={name} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, ...values]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {values.map((value, index) => (
                  <td key={head[index + 1]}>{value}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
