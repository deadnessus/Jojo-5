# Jojo-5

## A Cidade Escondida (`cidade-escondida/`)

Jogo de exploração em primeira pessoa, em 3D de verdade, no estilo dos jogos 3D dos anos 90 (como o Quake): tochas que iluminam as paredes, monstros com corpo em 3D que desmontam quando são derrotados, e dá para olhar para cima e para baixo. Você explora uma cidade perdida no deserto e o templo dela, pega artefatos antigos e armas (espada, pistola, arco e Cajado do Sol) e enfrenta esqueletos, múmias e o Faraó Múmia.

- Vídeo do final (dá para pular): você conserta o avião, volta para casa com os tesouros, vende tudo, vira bilionário e compra uma mansão.
- Vídeo de abertura (dá para pular): você é demitido, fica sem dinheiro, decide procurar artefatos para vender, acha um avião velho, voa sobre a selva e o avião cai na frente da cidade (os destroços ficam na clareira).
- 3 fases: A Cidade Escondida (você começa na selva e entra por um portão que se fecha sozinho atrás de você; é uma cidade de verdade perdida no meio da selva: avenida reta, praça central, quarteirões com casas de tamanhos diferentes, ruínas desmoronadas e montes de pedra para subir pulando, árvores, pirâmides de musgo saindo da floresta e a pirâmide principal no fim), Dentro da Pirâmide (desafios: corredor de espinhos, corredor de dardos, labirinto escuro, alavancas na ordem do mural e perguntas difíceis) e A Câmara do Faraó.
- Procurar 🔍: nos destroços do avião e em algumas ruínas, fique parado 5 segundos e ache uma caixa amarela com dinheiro. A caixa dos destroços do avião também tem um mapa do tesouro 📜 (tecla T ou botão 📜) com o caminho até o artefato mais perto; o X aparece também no mapa do canto. Os artefatos (com cara de peças reais de ouro e pedras) também valem dinheiro. O portão da cidade fecha sozinho quando você entra, mas abre de novo quando você chega perto.
- Segredo: numa casa perto do portão, uma charada na parede ensina a ordem das pedras do chão; na ordem certa abre um alçapão para a Cidade Subterrânea (galeria de estátuas de faraó, cidade na caverna com cristais e um tesouro de ouro). A escada de lá volta para a cidade de cima, do jeito que você deixou.
- Níveis: derrotar monstros dá XP; a cada nível você escolhe um poder (força, vida ou uma habilidade especial: pernas rápidas, pulo duplo, escudo, mãos ligeiras, ímã de tesouros ou cura sozinha).
- A pirâmide da cidade tem uma escadaria na frente que leva ao templo no topo, onde fica a entrada.
- Gráficos realistas (sombras do sol, relevo, imagem nítida) ou leves, e imagem antiga (como filme velho: sépia, granulado e riscos) ou normal, escolhidos no menu de pausa.
- Dá para pular (Espaço ou botão ⤴️). A pirâmide é alta por dentro: você entra embaixo e sobe uma escadaria.
- Armadilhas (espinhos e placas que disparam dardos). Os monstros novos saem de sarcófagos que aparecem no cenário.
- Grama nas ruas, portas de madeira que abrem na dobradiça, baús com prêmios e a noite chegando na cidade (com lanterna 🔦, tecla F).
- Flecha que erra: bate na parede (ou no chão), cai e fica no chão brilhando; passe por cima para pegar de volta (+1 flecha). Flecha que acerta o monstro não volta.
- Binóculo 🔭 (tecla B): aproxima bastante a visão para ver longe.
- Botão de mira 🎯 (botão direito do mouse ou E no computador): aproxima a visão para acertar de longe.
- Pedras das Perguntas (quiz) na cidade e no templo: acertar abre passagens secretas e dá prêmios; errar acorda os guardiões. As perguntas ficam em `cidade-escondida/perguntas.js`.
- Salvar: o jogo salva sozinho (a cada 20 segundos, ao pausar e ao começar uma fase) e também pelo botão 💾 Salvar jogo da pausa. Fica guardado só no navegador do aparelho (`localStorage`, chave `cidade-save-v1`), nada vai para a internet. Na tela inicial aparece Continuar. O save é apagado quando você vence o jogo.
- Funciona no computador (teclado e mouse) e no celular (controles de toque).
- Todas as imagens, modelos 3D e sons são feitos pelo próprio código. A única biblioteca é o Three.js (3D), guardada em `cidade-escondida/vendor/` (licença MIT).
- Arquivos: `jogo.js` (regras, controles, perguntas e sons), `mundo3d.js` (desenho 3D), `abertura.js` (vídeo de abertura), `niveis.js` (mapas das fases), `perguntas.js` (perguntas).
- Para jogar no computador: abra `cidade-escondida/index.html` no navegador.

## Histórico

O jogo **Invasão Estelar** mudou para o repositório `deadnessus/Megamania` em 20/11/2026: lá estão o jogo, o histórico, o plano de evolução e as issues. O histórico mais antigo continua aqui no Git, inclusive a primeira versão (com futebol).

As regras do queres.games para jogos estão no `CLAUDE.md` e nas skills de `.claude/skills/`.
