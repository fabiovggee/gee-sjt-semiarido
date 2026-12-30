/**
 * 03 - Precipitação do TerraClimate calibrada por estação pluviométrica
 *
 * Autor: Fábio Vitorino Gomes
 * Relacionado ao trabalho "Distribuição espacial da precipitação na bacia do
 * Riacho do Tigre através de dados calibrados do TerraClimate" (1º SNNEGBH,
 * Recife, 2026 - menção honrosa).
 *
 * O que faz: em bacias com uma única estação, estima a chuva mensal em toda a
 * área. O valor do TerraClimate no pixel da estação é comparado com o valor
 * medido, e a razão entre os dois corrige todos os pixels:
 *
 *   fator = chuva medida na estação / chuva do TerraClimate no mesmo pixel
 *   chuva calibrada = TerraClimate x fator
 *
 * Limitação: o fator é único para a área e para o mês. Ele ajusta a quantidade
 * de chuva, mas o padrão espacial continua sendo o do TerraClimate.
 *
 * Como usar: cole no Code Editor (https://code.earthengine.google.com),
 * ajuste a seção CONFIGURAÇÃO e clique em Run.
 */

// ---------------------------------------------------------------- CONFIGURAÇÃO

// Área de estudo. O padrão é o retângulo em torno da Bacia do Riacho do Tigre
// (São João do Tigre, PB). Para usar o limite da sua bacia, troque por:
// var bacia = ee.FeatureCollection('projects/SEU-PROJETO/assets/SUA_BACIA').geometry();
var bacia = ee.Geometry.Rectangle([-36.9439, -8.2570, -36.5730, -7.9224]);

// Coordenada da estação: [longitude, latitude]. OBRIGATÓRIO para resultados
// válidos. Com null, o script usa o centro da área apenas como demonstração.
var COORD_ESTACAO = null;      // ex.: [-36.85, -8.08]

var ANO = 2024;
var MES = 1;
var CHUVA_ESTACAO_MM = 43.7;   // total do mês medido na estação

var ESCALA_AMOSTRA_M = 4000;   // o pixel nativo do TerraClimate tem ~4.638 m

var EXPORTAR = false;          // true: cria as tarefas de exportação

// ---------------------------------------------------------------- PROCESSAMENTO

var estacao = COORD_ESTACAO ? ee.Geometry.Point(COORD_ESTACAO) : bacia.centroid(1);
if (!COORD_ESTACAO) {
  print('AVISO: COORD_ESTACAO não foi preenchida. Resultado apenas demonstrativo.');
}

var inicio = ee.Date.fromYMD(ANO, MES, 1);
var fim = inicio.advance(1, 'month');  // a data final não é incluída no filtro

var original = ee.ImageCollection('IDAHO_EPSCOR/TERRACLIMATE')
  .filterDate(inicio, fim)
  .select('pr')                        // precipitação acumulada no mês (mm)
  .first()
  .rename('pr_orig');

var chuvaNoPixel = ee.Number(original.reduceRegion({
  reducer: ee.Reducer.first(),
  geometry: estacao,
  scale: ESCALA_AMOSTRA_M
}).get('pr_orig'));

// Se o TerraClimate indicar 0 mm no pixel, a razão não existe.
var fator = ee.Number(CHUVA_ESTACAO_MM).divide(chuvaNoPixel);

var calibrada = original.multiply(fator).rename('pr_calib');
var diferenca = calibrada.subtract(original).rename('pr_diff');
var resultado = original.addBands(calibrada).addBands(diferenca).toFloat().clip(bacia);

// Um ponto por pixel amostrado, com coordenadas.
var pontos = resultado.sample({
  region: bacia,
  scale: ESCALA_AMOSTRA_M,
  geometries: true
}).map(function (f) {
  var coords = f.geometry().coordinates();
  return f.set({lon: coords.get(0), lat: coords.get(1)});
});

var medias = resultado.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: bacia,
  scale: ESCALA_AMOSTRA_M
});

// ---------------------------------------------------------------- RESULTADOS

var visChuva = {
  min: 0,
  max: 300,
  palette: ['8B0000', 'FF0000', 'FF9999', 'FFFFE5', 'FFFF00', '80FF00',
            '00FF1A', '00FFE5', '0080FF', '0000FF', '00008B']
};
var visDiferenca = {min: -100, max: 100, palette: ['B2182B', 'F7F7F7', '2166AC']};

Map.centerObject(bacia, 11);
Map.addLayer(resultado.select('pr_orig'), visChuva, 'TerraClimate original (mm)');
Map.addLayer(resultado.select('pr_calib'), visChuva, 'Precipitação calibrada (mm)');
Map.addLayer(resultado.select('pr_diff'), visDiferenca, 'Diferença (mm)', false);
Map.addLayer(estacao, {color: 'black'}, 'Estação');

print('TerraClimate no pixel da estação (mm):', chuvaNoPixel);
print('Fator de calibração:', fator);
print('Médias na área (mm):', medias);
print('Pixels amostrados:', pontos.size(), pontos.limit(10));

if (EXPORTAR) {
  var nome = 'pr_calibrada_' + ANO + '_' + MES;
  Export.table.toDrive({
    collection: pontos,
    description: nome + '_pontos',
    folder: 'GEE_Exports',
    fileFormat: 'CSV',
    selectors: ['lon', 'lat', 'pr_orig', 'pr_calib', 'pr_diff']
  });
  Export.image.toDrive({
    image: resultado,
    description: nome + '_mapa',
    folder: 'GEE_Exports',
    region: bacia,
    scale: ESCALA_AMOSTRA_M,
    fileFormat: 'GeoTIFF'
  });
}
