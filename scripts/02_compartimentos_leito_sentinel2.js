/**
 * 02 - Compartimentos do leito de rios semiáridos por limiares espectrais
 *
 * Autor: Fábio Vitorino Gomes
 * Material do minicurso "Google Earth Engine aplicado à geomorfologia fluvial
 * de terras secas: mapeamento dos compartimentos do leito por classificação de
 * limiares espectrais" (16º SINAGEO, 2027).
 *
 * O que faz: classifica o entorno da drenagem em vegetação, sedimento exposto
 * e água, na estação chuvosa e na seca, e calcula quanto cada classe ganha ou
 * perde de área entre as duas.
 *
 * Como usar: cole no Code Editor (https://code.earthengine.google.com),
 * ajuste a seção CONFIGURAÇÃO e clique em Run.
 */

// ---------------------------------------------------------------- CONFIGURAÇÃO

// Área de estudo (padrão: entorno da Bacia do Riacho do Tigre, PB).
var area = ee.Geometry.Rectangle([-36.9439, -8.2570, -36.5730, -7.9224]);

// Drenagem. O padrão é uma base global pública, que serve só para testar o
// script: o traçado é generalizado e pode não coincidir com o leito real.
// Para resultados válidos, use a sua drenagem vetorizada:
// var drenagem = ee.FeatureCollection('projects/SEU-PROJETO/assets/SUA_DRENAGEM');
var drenagem = ee.FeatureCollection('WWF/HydroSHEDS/v1/FreeFlowingRivers')
  .filterBounds(area);

var LARGURA_BUFFER_M = 50;     // para cada lado da drenagem

// Períodos. A data final não é incluída no filtro.
var CHUVA = {inicio: '2025-02-01', fim: '2025-06-01'};
var SECA = {inicio: '2025-08-01', fim: '2025-12-01'};

var NUVEM_MAX_PCT = 20;        // descarta cenas com mais nuvens que isto
var MASCARAR_NUVENS = false;   // true: também remove nuvens e sombras por pixel

// Limiares. Devem ser ajustados e validados para cada área.
var LIMIAR_NDVI = 0.5;         // acima: vegetação
var LIMIAR_BRILHO = 1500;      // acima: sedimento exposto (refletância x 10.000)
var LIMIAR_MNDWI = 0.1;        // acima: água

var EXPORTAR = false;          // true: cria a tarefa de exportação do CSV

// ---------------------------------------------------------------- PROCESSAMENTO

var trecho = drenagem.geometry()
  .intersection(area, ee.ErrorMargin(1))
  .buffer(LARGURA_BUFFER_M);

// Remove sombra (3), nuvem média (8), nuvem alta (9) e cirrus (10).
function mascararNuvens(img) {
  var scl = img.select('SCL');
  var limpo = scl.neq(3).and(scl.neq(8)).and(scl.neq(9)).and(scl.neq(10));
  return img.updateMask(limpo);
}

function composicao(periodo) {
  var col = ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(trecho)
    .filterDate(periodo.inicio, periodo.fim)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', NUVEM_MAX_PCT));
  if (MASCARAR_NUVENS) {
    col = col.map(mascararNuvens);
  }
  return col.median().clip(trecho);
}

// 1 = vegetação, 2 = sedimento exposto, 3 = água. A água tem prioridade.
function classificar(img) {
  var ndvi = img.normalizedDifference(['B8', 'B4']);
  var mndwi = img.normalizedDifference(['B3', 'B11']);
  var brilho = img.select(['B2', 'B3', 'B4']).reduce(ee.Reducer.mean());

  return ee.Image(0)
    .where(ndvi.gt(LIMIAR_NDVI), 1)
    .where(ndvi.lte(LIMIAR_NDVI).and(brilho.gt(LIMIAR_BRILHO)), 2)
    .where(mndwi.gt(LIMIAR_MNDWI), 3)
    .rename('classe')
    .clip(trecho);
}

var NOMES = ['sem_classe', 'vegetacao', 'sedimento_exposto', 'agua'];

// Área de cada classe em m². "sem_classe" inclui pixels sem imagem válida.
function areaPorClasse(classes) {
  var bandas = ee.Image.cat(NOMES.map(function (nome, valor) {
    return classes.eq(valor).multiply(ee.Image.pixelArea()).rename(nome);
  }));
  return bandas.reduceRegion({
    reducer: ee.Reducer.sum(),
    geometry: trecho,
    scale: 10,
    maxPixels: 1e10
  });
}

var classesChuva = classificar(composicao(CHUVA));
var classesSeca = classificar(composicao(SECA));
var areaChuva = areaPorClasse(classesChuva);
var areaSeca = areaPorClasse(classesSeca);

// Tabela em hectares. Diferença = seca - chuva (negativo: a classe perdeu área).
var tabela = ee.FeatureCollection(NOMES.map(function (nome) {
  var chuvaHa = ee.Number(areaChuva.get(nome)).divide(10000);
  var secaHa = ee.Number(areaSeca.get(nome)).divide(10000);
  return ee.Feature(null, {
    classe: nome,
    chuva_ha: chuvaHa,
    seca_ha: secaHa,
    diferenca_ha: secaHa.subtract(chuvaHa)
  });
}));

// ---------------------------------------------------------------- RESULTADOS

var visClasses = {min: 1, max: 3, palette: ['green', 'orange', 'blue']};

Map.centerObject(area, 11);
Map.addLayer(drenagem, {color: 'cyan'}, 'Drenagem', true, 0.4);
Map.addLayer(classesChuva.selfMask(), visClasses, 'Classes - chuva');
Map.addLayer(classesSeca.selfMask(), visClasses, 'Classes - seca');

print('Área por classe (ha):', tabela);
print(ui.Chart.feature.byFeature(tabela, 'classe', ['chuva_ha', 'seca_ha'])
  .setChartType('ColumnChart')
  .setOptions({
    title: 'Área por classe: chuva x seca',
    vAxis: {title: 'Área (ha)'}
  }));

if (EXPORTAR) {
  Export.table.toDrive({
    collection: tabela,
    description: 'area_compartimentos_leito',
    folder: 'GEE_Exports',
    fileFormat: 'CSV',
    selectors: ['classe', 'chuva_ha', 'seca_ha', 'diferenca_ha']
  });
}
