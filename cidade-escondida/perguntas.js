// Perguntas das Pedras das Perguntas. A primeira resposta de cada uma é a certa
// (o jogo embaralha a ordem antes de mostrar).
'use strict';

const PERGUNTAS = [
  ['Quem eram os faraós?', 'Os reis do Egito antigo', 'Soldados de Roma', 'Piratas do mar'],
  ['Em que país ficam as pirâmides de Gizé?', 'Egito', 'Brasil', 'Japão'],
  ['Qual rio famoso passa pelo Egito?', 'Rio Nilo', 'Rio Amazonas', 'Rio São Francisco'],
  ['Por que os egípcios faziam múmias?', 'Para conservar o corpo de quem morreu', 'Para assustar os ladrões', 'Para fazer roupas'],
  ['Como se chama a escrita com desenhos do Egito antigo?', 'Hieróglifos', 'Emojis', 'Grafite'],
  ['A Esfinge de Gizé tem corpo de qual animal?', 'Leão', 'Cavalo', 'Elefante'],
  ['Quantos lados tem a base de uma pirâmide do Egito?', '4', '3', '6'],
  ['Em qual grande deserto fica o Egito?', 'Saara', 'Atacama', 'Deserto do Polo Sul'],
  ['O escaravelho é um tipo de…', 'Besouro', 'Peixe', 'Passarinho'],
  ['Em que os egípcios escreviam, feito de uma planta?', 'Papiro', 'Plástico', 'Vidro'],
  ['Qual destes animais era sagrado para os egípcios?', 'Gato', 'Pinguim', 'Canguru'],
  ['Quantos ossos tem o corpo de um adulto?', '206', '50', '1000'],
  ['Qual é o osso da cabeça?', 'Crânio', 'Fêmur', 'Costela'],
  ['Qual é o maior osso do corpo?', 'Fêmur, o osso da coxa', 'O osso do dedinho', 'O osso da orelha'],
  ['Se 1 esqueleto tem 2 pernas, quantas pernas têm 4 esqueletos?', '8', '6', '10'],
  ['Quanto é 7 × 8?', '56', '54', '48'],
  ['Quanto é 12 + 15?', '27', '25', '37'],
  ['Quanto é 100 − 35?', '65', '75', '55'],
  ['Você tem 3 artefatos e acha mais 4. Com quantos fica?', '7', '6', '12'],
  ['O Sol é uma…', 'Estrela', 'Lua', 'Nuvem'],
  ['O ouro é um…', 'Metal', 'Tipo de planta', 'Tipo de bicho'],
  ['A múmia anda devagar e o esqueleto anda rápido. Quem chega primeiro?', 'O esqueleto', 'A múmia', 'Os dois juntos'],
  ['O que uma bússola mostra?', 'A direção norte', 'A hora', 'A temperatura'],
  ['Qual é o animal chamado de “navio do deserto”?', 'Camelo', 'Golfinho', 'Pato'],
];

// Perguntas da pirâmide e da câmara do Faraó (um pouco mais difíceis que as da cidade)
const PERGUNTAS_DIFICEIS = [
  ['Quanto é 6 × 5?', '30', '25', '35'],
  ['Quanto é 20 ÷ 2?', '10', '12', '5'],
  ['Quanto é 10 × 10?', '100', '1000', '20'],
  ['Quanto é 50 − 20?', '30', '20', '40'],
  ['Quanto é 3 × 3?', '9', '6', '12'],
  ['Quanto é a metade de 20?', '10', '5', '15'],
  ['Quanto é 15 + 5?', '20', '25', '15'],
  ['Quantos minutos tem 1 hora?', '60', '100', '30'],
  ['Quantos dias tem uma semana?', '7', '5', '10'],
  ['Quantos lados tem um triângulo?', '3', '4', '5'],
  ['Qual é o maior planeta do Sistema Solar?', 'Júpiter', 'Lua', 'Terra'],
  ['Qual destes era um faraó famoso?', 'Tutancâmon', 'Pelé', 'Papai Noel'],
  ['Onde fica a Grande Pirâmide?', 'Em Gizé, no Egito', 'Em Paris', 'No Rio de Janeiro'],
  ['Em que continente fica o Egito?', 'África', 'Ásia', 'Europa'],
  ['Qual é a capital do Egito?', 'Cairo', 'Lisboa', 'Tóquio'],
  ['Os hieróglifos são…', 'Desenhos que eram uma escrita', 'Um tipo de comida', 'Um dinossauro'],
  ['Quantos anos tem um século?', '100', '10', '1000'],
  ['Qual destes animais é um mamífero?', 'Baleia', 'Tubarão', 'Peixe-palhaço'],
  ['Que órgão bombeia o sangue pelo corpo?', 'Coração', 'Pulmão', 'Estômago'],
  ['Que gás as plantas soltam e a gente respira?', 'Oxigênio', 'Fumaça', 'Hélio'],
  ['Quantas pernas tem uma aranha?', '8', '6', '4'],
  ['Se 2 esqueletos têm 2 braços cada, quantos braços são?', '4', '2', '6'],
];

if (typeof module !== 'undefined') module.exports = { PERGUNTAS, PERGUNTAS_DIFICEIS };
