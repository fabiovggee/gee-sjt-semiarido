/**
 * 01 - GIF animado do NDVI (MODIS) para uma bacia hidrográfica
 *
 * Autor: Fábio Vitorino Gomes
 * Adaptado do tutorial "MODIS NDVI Times Series Animation", de jdbcode
 * (Google Earth Engine Community):
 * https://developers.google.com/earth-engine/tutorials/community/modis-ndvi-time-series-animation
 *
 * O que faz: monta uma animação com um quadro a cada 16 dias.
 *   MODO = 'ano'      -> NDVI observado no ano escolhido
 *   MODO = 'mediana'  -> mediana de todos os anos da série, para cada
 *                        período de 16 dias (comportamento sazonal típico)
 *
 * Como usar: cole no Code Editor (https://code.earthengine.google.com),
 * ajuste a seção CONFIGURAÇÃO e clique em Run. O link do GIF sai no Console.
 */

// ---------------------------------------------------------------- CONFIGURAÇÃO

// Área de estudo. O padrão é o retângulo em torno da Bacia do Riacho do Tigre
// (São João do Tigre, PB). Para usar o limite da sua bacia, troque por:
// var bacia = ee.FeatureCollection('projects/SEU-PROJETO/assets/SUA_BACIA').geometry();
var bacia = ee.Geometry.Rectangle([-36.9439, -8.2570, -36.5730, -7.9224]);

var ANO = 2025;
var MODO = 'ano';           // 'ano' ou 'mediana'
var QUADROS_POR_SEGUNDO = 4;
var LARGURA_PX = 600;

// ---------------------------------------------------------------- PROCESSAMENTO

var inicio = ee.Date.fromYMD(ANO, 1, 1);
var fim = inicio.advance(1, 'year');   // a data final não é incluída no filtro

// MOD13Q1: NDVI a cada 16 dias, 250 m. Valores multiplicados por 10.000.
var colecao = ee.ImageCollection('MODIS/061/MOD13Q1')
  .select('NDVI')
  .map(function (img) {
    var diaDoAno = ee.Date(img.get('system:time_start')).getRelative('day', 'year');
    return img.set('dia_do_ano', diaDoAno);
  });

var imagensDoAno = colecao.filterDate(inicio, fim);

// Agrupa as imagens de todos os anos que caem no mesmo período de 16 dias
// e calcula a mediana de cada grupo.
function medianaPorPeriodo() {
  var filtro = ee.Filter.equals({leftField: 'dia_do_ano', rightField: 'dia_do_ano'});
  var grupos = ee.ImageCollection(
    ee.Join.saveAll('mesmo_periodo').apply(imagensDoAno, colecao, filtro)
  );
  return grupos.map(function (img) {
    return ee.ImageCollection.fromImages(img.get('mesmo_periodo'))
      .median()
      .rename('NDVI');
  });
}

var serie = MODO === 'mediana' ? medianaPorPeriodo() : imagensDoAno;

// ---------------------------------------------------------------- VISUALIZAÇÃO

var visNdvi = {
  min: 0,
  max: 9000,
  palette: [
    'FFFFFF', 'CE7E45', 'DF923D', 'F1B555', 'FCD163', '99B718', '74A901',
    '66A000', '529400', '3E8601', '207401', '056201', '004C00', '023B01',
    '012E01', '011D01', '011301'
  ]
};

var quadros = serie.map(function (img) {
  return img.visualize(visNdvi).clip(bacia);
});

var parametrosGif = {
  region: bacia.bounds(),
  dimensions: LARGURA_PX,
  crs: 'EPSG:3857',
  framesPerSecond: QUADROS_POR_SEGUNDO
};

Map.centerObject(bacia, 11);
Map.addLayer(serie.mean().clip(bacia), visNdvi, 'NDVI médio');

print('Número de quadros:', serie.size());
print('Link do GIF:', quadros.getVideoThumbURL(parametrosGif));
print(ui.Thumbnail(quadros, parametrosGif));
