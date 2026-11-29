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

// Perguntas mais difíceis (dentro da pirâmide e na câmara do Faraó)
const PERGUNTAS_DIFICEIS = [
  ['Quanto é 9 × 7?', '63', '56', '72'],
  ['Quanto é 144 ÷ 12?', '12', '14', '11'],
  ['Quanto é 25 × 4?', '100', '90', '125'],
  ['Quanto é 1000 − 365?', '635', '645', '735'],
  ['Quanto é 3 × 3 × 3?', '27', '9', '18'],
  ['Quanto é a metade de 250?', '125', '150', '115'],
  ['Quanto é 15 + 27 + 8?', '50', '48', '52'],
  ['Quantos minutos têm 3 horas?', '180', '120', '300'],
  ['Quantos dias tem um ano bissexto?', '366', '365', '364'],
  ['Quantos lados tem um hexágono?', '6', '8', '5'],
  ['Qual é o maior planeta do Sistema Solar?', 'Júpiter', 'Saturno', 'Terra'],
  ['Qual faraó ficou famoso porque o túmulo dele foi achado quase intacto em 1922?', 'Tutancâmon', 'Ramsés II', 'Cleópatra'],
  ['Qual é a maior pirâmide do Egito?', 'A Grande Pirâmide de Gizé', 'A Pirâmide de Degraus', 'A Pirâmide Vermelha'],
  ['Em que continente fica o Egito?', 'África', 'Ásia', 'Europa'],
  ['Qual é a capital do Egito?', 'Cairo', 'Alexandria', 'Luxor'],
  ['Como se chama a pedra que ajudou a entender os hieróglifos?', 'Pedra de Roseta', 'Pedra do Sol', 'Pedra Filosofal'],
  ['Uma múmia dormiu 3 mil anos. Quantos séculos ela dormiu?', '30', '300', '3'],
  ['Qual destes animais é um mamífero?', 'Baleia', 'Tubarão', 'Crocodilo'],
  ['Que órgão bombeia o sangue pelo corpo?', 'Coração', 'Pulmão', 'Fígado'],
  ['Que gás as plantas soltam e a gente respira?', 'Oxigênio', 'Gás carbônico', 'Hélio'],
  ['Quantas pernas tem uma aranha?', '8', '6', '10'],
  ['Se 4 esqueletos têm 2 braços cada e 1 perdeu um braço, quantos braços sobraram?', '7', '8', '6'],
];

if (typeof module !== 'undefined') module.exports = { PERGUNTAS, PERGUNTAS_DIFICEIS };
