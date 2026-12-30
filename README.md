# Google Earth Engine para geomorfologia e clima do semiárido

Scripts em JavaScript para o Google Earth Engine, desenvolvidos na minha pesquisa de doutorado em Geografia (UFPB) na Bacia do Riacho do Tigre, em São João do Tigre, Paraíba.

*JavaScript scripts for Google Earth Engine on vegetation, dryland river channels and rainfall in the Brazilian semi-arid region.*

## Scripts

| Script | O que faz | Dados |
|---|---|---|
| [`01_ndvi_gif_modis.js`](scripts/01_ndvi_gif_modis.js) | GIF animado do NDVI a cada 16 dias, para um ano ou para a mediana da série | MODIS MOD13Q1 |
| [`02_compartimentos_leito_sentinel2.js`](scripts/02_compartimentos_leito_sentinel2.js) | Classifica vegetação, sedimento exposto e água no leito e compara a área entre as estações chuvosa e seca | Sentinel-2 SR |
| [`03_precipitacao_terraclimate_calibrada.js`](scripts/03_precipitacao_terraclimate_calibrada.js) | Estima a chuva mensal em toda a bacia, corrigindo o TerraClimate com uma estação pluviométrica | TerraClimate |

## Como usar

1. Tenha uma conta no [Google Earth Engine](https://earthengine.google.com).
2. Abra o [Code Editor](https://code.earthengine.google.com) e cole o script.
3. Ajuste a seção `CONFIGURAÇÃO`, no início do arquivo.
4. Clique em **Run**.

A área padrão é um retângulo em torno da bacia. Para outra área, use uma geometria ou um asset seu.

## Antes de usar os resultados

- **Script 02:** a drenagem padrão é uma base global generalizada, útil só para teste. Use a sua drenagem e valide os limiares para a sua área.
- **Script 03:** ao mudar de área ou de mês, troque a coordenada da estação e o valor medido. O fator de calibração é a razão entre o valor medido e o do TerraClimate, único para a área e o mês. O padrão espacial continua sendo o do TerraClimate.

## Trabalho relacionado

Texto publicado sobre o tema do script 03:

GOMES, F. V.; CASTELO BRANCO, A. O. T.; RODRIGUES, J. M.; SOUZA, J. O. P. Distribuição espacial da precipitação na bacia do Riacho do Tigre através de dados calibrados do TerraClimate. In: 1º Simpósio Norte-Nordeste de Estudos Geográficos sobre Bacias Hidrográficas, Recife, 2026. Menção honrosa. [Ver trabalho](https://www.even3.com.br/anais/i-simposio-norte-nordeste-de-estudos-geograficos-sobre-bacias-hidrograficas-642190/1611204-distribuicao-espacial-da-precipitacao-na-bacia-do-riacho-do-tigre-atraves-de-dados-calibrados-do-terreclimate/)

## Créditos

O script 01 é adaptado do tutorial [MODIS NDVI Times Series Animation](https://developers.google.com/earth-engine/tutorials/community/modis-ndvi-time-series-animation), da comunidade do Google Earth Engine.

## Autor

**Fábio Vitorino Gomes**, geógrafo, doutorando em Geografia (UFPB)

Scripts desenvolvidos por mim. O script 01 parte do tutorial citado em Créditos.

[LinkedIn](https://www.linkedin.com/in/fábio-vitorino-985984377) · [ORCID](https://orcid.org/0000-0001-7204-9979)
