/** Os dados do gráfico em texto, para quem usa leitor de tela. */
export function TabelaParaLeitor({
  legenda,
  colunas,
  linhas,
}: {
  legenda: string;
  colunas: string[];
  /** A primeira célula dá nome à linha. */
  linhas: string[][];
}) {
  return (
    // Quem some é a caixa em volta: uma tabela não aceita ficar com 1 px.
    <div className="sr-only">
      <table>
        <caption>{legenda}</caption>
        <thead>
          <tr>
            {colunas.map((coluna) => (
              <th key={coluna} scope="col">
                {coluna}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map(([nome, ...valores]) => (
            <tr key={nome}>
              <th scope="row">{nome}</th>
              {valores.map((valor, i) => (
                <td key={colunas[i + 1]}>{valor}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
