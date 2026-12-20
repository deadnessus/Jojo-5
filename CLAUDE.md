# queres.games: medição de uso e melhorias

**O jogo Invasão Estelar, que ficava aqui na pasta `invasao-estelar/`, mudou para o repositório `deadnessus/Megamania` em 20/11/2026** (lá estão o jogo, o histórico, o plano de evolução e as issues). Este repositório ficou sem jogo. As regras abaixo valem para o próximo jogo feito aqui e publicado no queres.games (https://queres.games), que é publicado por outro repositório (`deadnessus/queres-games`).

**A telemetria é automática pelo site.** O site mede, de forma anônima, sessões, tempo de uso, erros de JavaScript, celular ou computador, tamanho de tela e se o aparelho volta em outro dia, e marca tudo com a versão do jogo.
- **Não crie analytics próprio** neste jogo: nada de Google Analytics, contadores, `fetch` para servidores de medição, cookies de medição, nem identificador de jogador. É um site para crianças (LGPD): não coletamos nome, e-mail, IP nem texto livre. (O ranking do jogo, com apelido da conta, é outra coisa e continua como está.)
- **Não precisa importar nenhum script de medição.** Não mexa em `/telemetria.js`.
- Erros de JavaScript já são registrados sozinhos. Não esconda erros com `try/catch` vazio só para o console ficar limpo.

**Avisar um acontecimento do jogo (opcional)**, para ver depois onde as crianças travam ou desistem:

```js
window.QG?.evento?.('fase_concluida', { fase: 3 });
```

Regras:
1. O nome precisa estar na lista do arquivo `qg-eventos.json`, na **raiz** deste repositório, assim: `{ "eventos": ["fase_concluida", "jogo_perdido"] }` (até 12 nomes; letras minúsculas, números e `_`; 2 a 32 letras). Nome fora da lista é ignorado. A lista só vale depois da próxima publicação do jogo no site.
2. Dados: no máximo 2 pares. Valor é número inteiro ou palavra curta (até 16 letras/números). **Nunca** nome de pessoa, texto digitado, e-mail ou qualquer coisa que identifique alguém.
3. Use poucos valores diferentes (`fase: 3`, `modo: 'facil'`). **Não** mande pontuação, tempo ou contagem alta como valor: cada valor diferente vira uma linha no banco. Para isso, use faixas (`nivel: 3`).
4. A chamada nunca dá erro e pode ser chamada em qualquer lugar do jogo; fora do site (no seu computador) ela não faz nada.
5. Não altere o jogo para usar eventos sem o pedido de quem manda no jogo.

**Sugestões de melhoria ficam nas issues deste repositório.** Quando alguém (uma pessoa ou uma rotina automática) achar um problema ou uma ideia a partir dos números do site, a sugestão deve virar uma **issue** aqui, escrita em português simples, com: o que foi observado, em qual versão (commit) do jogo, e uma ideia do que mudar. Não faça a mudança sem que alguém aprove a issue.


## Skills deste repositório e boas práticas (queres.games)

Use-as: elas têm o passo a passo e um verificador automático.
- **`preparar-jogo-para-queres-games`**: antes de pedir para publicar, ao começar um jogo ou ao conferir. Rode o verificador e siga o checklist.
- **`telemetria-queres-games`**: botões com nomes claros e `QG.evento`.
- **`privacidade-infantil`**: o que nunca coletar (LGPD, crianças), conta de apelido, online sem chat.
- **`melhorias-por-issues`**: como transformar os números do painel em issues.

## Regras que nunca mudam
- É um site para **crianças**: sem dado pessoal, sem chat, sem texto livre enviado a servidor, sem rastreadores.
- **Tudo dentro do jogo**: nada de CDN, Google Fonts ou outro site. Caminhos relativos.
- **A telemetria é automática pelo site.** Não crie analytics próprio nem importe script de medição.
- Login e ranking só pela conta do site (`/conta.js`); nada de telas de login próprias.
- Português do Brasil, linguagem simples (o dono não é programador).
- **Botões com `id` ou `data-...` claros e estáveis**, sem dado pessoal: o site conta quantas vezes cada botão é usado, pelo nome técnico (nunca pelo texto).

## Texturas: aprovação antes de subir para o jogo
O agente **`aprovador-texturas`** (`.claude/agents/aprovador-texturas.md`) confere **toda textura nova ou que mudou** antes de ela subir para o jogo (prévia, site ou merge), do mesmo jeito que o revisor 3D (decisão do dono, 29/11/2026).
- **Quando chamar:** imagem nova ou trocada, textura desenhada pelo código (canvas), mapas de material (cor, relevo, aspereza, brilho, transparência, reflexo) ou mudança de tamanho e repetição. **Não chamar** para interface 2D (botões, menus), som ou regras do jogo.
- **Fotos:** `node .claude/skills/aprovar-texturas/fotos-texturas.mjs` (todas as cenas) ou `... cena1,cena2`. Vão para `fotos-texturas/` (fora do git), com a lista `fotos-texturas/LEIA.md`. As cenas ficam no `texturas.config.json` (ver a skill `aprovar-texturas`).
- **No máximo 2 rodadas por mudança.** Avise o aprovador de qual rodada se trata (1 ou 2). Não existe 3ª.
- **Termina sempre aprovado:** **APROVADO** (nada a corrigir) ou **APROVADO COM RECOMENDAÇÕES** (o que vale melhorar vai para o `pendencias.md`, seção "Texturas", que o aprovador atualiza; faça o commit desse arquivo junto). Depois da 1ª rodada, dá para corrigir e chamar a 2ª.
- **Registro:** o que já foi aprovado fica no `revisoes-texturas.md`. Textura registrada não é revisada de novo, a menos que o dono peça.
- Salvar o trabalho na branch antes do veredito pode, desde que a mensagem do commit diga "em aprovação de texturas".
