const AREAS = {
  matematicas: {nombre:"Matemáticas", icono:"➗", color:"#e17055"},
  sociales: {nombre:"Sociales", icono:"🌎", color:"#0984e3"},
  razonamiento: {nombre:"Razonamiento lógico", icono:"🧩", color:"#00b894"}
};
// tipos: "opcion" (opciones + correcta=índice) | "texto" (correcta = respuesta o lista de respuestas válidas)
let MODULOS = [
  {id:"mat-s1-fracciones", area:"matematicas", semana:1, titulo:"Fracciones básicas", preguntas:[
    {tipo:"opcion", enunciado:"¿Cuánto es 1/2 + 1/4?", opciones:["3/4","2/6","1/6"], correcta:0},
    {tipo:"texto", enunciado:"¿Cuánto es 3 × 7?", correcta:["21"]},
    {tipo:"opcion", enunciado:"¿Cuál fracción es mayor?", opciones:["1/3","1/2","1/4"], correcta:1}
  ]},
  {id:"soc-s1-colombia", area:"sociales", semana:1, titulo:"Colombia y sus regiones", preguntas:[
    {tipo:"opcion", enunciado:"¿Cuál es la capital de Colombia?", opciones:["Medellín","Bogotá","Cali"], correcta:1},
    {tipo:"opcion", enunciado:"¿Cuántas regiones naturales tiene Colombia?", opciones:["6","4","8"], correcta:0},
    {tipo:"texto", enunciado:"¿En qué departamento está Medellín?", correcta:["antioquia"]}
  ]},
  {id:"raz-s1-patrones", area:"razonamiento", semana:1, titulo:"Secuencias y patrones", preguntas:[
    {tipo:"texto", enunciado:"Completa: 2, 4, 6, 8, __", correcta:["10"]},
    {tipo:"opcion", enunciado:"¿Cuál no pertenece? Perro, Gato, Mesa, Caballo", opciones:["Perro","Gato","Mesa","Caballo"], correcta:2},
    {tipo:"texto", enunciado:"Completa: 1, 3, 9, 27, __", correcta:["81"]}
  ]}
];
let PREMIOS_INICIALES = [
  {id:"p1", nombre:"Elegir la película del fin de semana", costo:5},
  {id:"p2", nombre:"Helado", costo:8},
  {id:"p3", nombre:"Salida especial", costo:15}
];
