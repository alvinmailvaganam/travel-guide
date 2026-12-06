const DESTINATIONS = [
{id:'tulum',updated:'2026-12-05',name:'Tulum',region:'Mexico · Quintana Roo',tag:'Street food, ruins & cenotes',color:'#176c69',intro:'Explore the walkable town centre, coastal archaeological sites and freshwater swimming holes. The hotel zone is separate from downtown and generally more expensive.',bbox:'-87.51,20.15,-87.36,20.28',places:[["Food","Taquería Honorio","A breakfast and lunch taquería known for slow-roasted Yucatán-style pork tacos.","https://maps.me/maps/country-mexico/city-tulum-297773961/","Calle Satélite Sur, Tulum Centro",["Superfoods Life","https://www.superfoodslife.com/best-breakfast-tulum/"]],["Food","Antojitos La Chiapaneca","Casual taquería known for tacos al pastor with pineapple.","https://tulumnow.com/places/tulum/antojitos-la-chiapaneca/","Avenida Tulum, Tulum Centro"],['Food','Parque Dos Aguas','Public square and nearby street-food stalls; explore in the evening.'],["Food","Palma Central","Outdoor food-truck park with tacos, arepas and pizza.","https://palmacentral.com/food/","Avenida Kukulkán 6, Tulum",["Tulum Now","https://tulumnow.com/places/tulum/palma-central/"]],['Nightlife','Batey Mojito & Guarapo Bar','Casual live music venue; check current hours.'],['Nightlife','La Guarida','Downtown bar; check current events.'],["Nature","Gran Cenote","A freshwater cenote with wooden walkways and stalactites, a short drive from town.","https://visitatulum.com/en/cenotes/gran-cenote/","Carretera Tulum–Cobá, Tulum",["Lonely Planet","https://www.lonelyplanet.com/articles/best-cenotes-to-visit-in-tulum"]],['Nature','Parque del Jaguar','Coastal nature and heritage area; check entry arrangements.','https://www.gob.mx/cultura/prensa/288222'],["Culture","Zona Arqueológica de Tulum","Clifftop Maya ruins overlooking the Caribbean, inside Parque del Jaguar.","https://lugares.inah.gob.mx/en/node/4361","Federal Highway 307, Km 230, Tulum"],['Beach','Playa Paraíso','Sandy Caribbean beach; check access and conditions.'],['Essentials','Banamex Tulum','Look for a bank-operated ATM and confirm the displayed fee.'],["Essentials","ADO Tulum","Downtown intercity bus terminal with regional and airport routes.","https://international.ado.com.mx/ado-bus/bus-station-guide/quintana-roo-and-the-mexican-caribbean-bus-stations?locale=en","Avenida Tulum, Tulum Centro"],['Essentials','Car rental Tulum','Compare total price including liability coverage and deposit.']]},
{id:'riviera-maya',updated:'2026-12-03',name:'Riviera Maya',region:'Mexico · Caribbean coast',tag:'Beaches, wildlife & coastal towns',color:'#8a633c',intro:'A coastal corridor of beaches, small towns and ecological attractions. Plan around Highway 307 and allow extra time for transfers.',bbox:'-87.36,20.32,-87.01,20.67',places:[['Nature','Akumal Bay','Guided sea-turtle snorkelling; follow protected-area rules and never touch wildlife.'],['Beach','Xpu-Há Beach','Beach clubs and sandy coastline; verify access fees.'],['Nature','Aktun Chen','Caves and nature activities; verify tour requirements.'],['Nature','Sian Ka’an Biosphere Reserve','Protected wetlands and wildlife; consider a licensed guided tour.'],['Culture','Playa del Carmen Quinta Avenida','Pedestrian shopping and dining area.'],['Food','Mercado Municipal Playa del Carmen','Explore local food and market stalls.'],['Nightlife','Calle 12 Playa del Carmen','Nightlife district; confirm venues and schedules.'],['Essentials','ADO Playa del Carmen','Bus connections to other regional destinations.','https://www.ado.com.mx/'],['Essentials','Playa del Carmen ferry terminal','Passenger ferries to Cozumel; compare operators and schedules.','https://turismo.cozumel.gob.mx/planea-tu-viaje/']]},
{id:'cozumel',updated:'2026-12-03',name:'Cozumel',region:'Mexico · Caribbean island',tag:'Reefs, lagoons & island wildlife',color:'#386f91',intro:'Take the ferry from Playa del Carmen and explore the island’s reefs, protected lagoons and cultural sites. Wildlife sightings are never guaranteed.',bbox:'-87.05,20.24,-86.73,20.64',places:[['Nature','Punta Sur Eco Beach Park','Coastal nature reserve with lagoons, reef and wildlife viewing.','https://cozumelparks.com/en/punta_sur/'],['Nature','El Cielo Cozumel','Guided snorkelling area known for starfish and marine life; choose responsible operators.'],['Nature','Chankanaab','Marine park with beach and snorkelling options.','https://cozumelparks.com/tickets'],['Culture','San Gervasio','Archaeological site surrounded by forest.','https://cozumelparks.com/tickets?parque=san-gervasio'],['Culture','Museo de la Isla de Cozumel','Island history and heritage.','https://cozumelparks.com/tickets'],['Food','Mercado Municipal Cozumel','Local market and casual Mexican food.'],['Beach','Playa Palancar','Beach and reef excursions; check access terms.'],['Essentials','Muelle Fiscal San Miguel de Cozumel','Passenger ferry arrivals and departures.','https://turismo.cozumel.gob.mx/planea-tu-viaje/'],['Essentials','Bank ATM San Miguel de Cozumel','Look for bank-operated ATMs and check posted fees.']]}
];

// Sourced additions to the public Tulum destination guide.
const TULUM_GUIDE = [
  ["Food","DelCielo","A downtown brunch café serving chilaquiles and French toast, with tables indoors and outside.","https://www.delcielotulum.com/","Avenida Satélite Sur 5, Tulum Centro",["Superfoods Life","https://www.superfoodslife.com/best-breakfast-tulum/"]],
  ["Food","El Camello Jr.","A casual seafood restaurant known for ceviche, fried fish, and generous portions.","https://tulumnow.com/places/tulum/el-camello-jr/","Avenida Tulum, Tulum Centro",["National Geographic","https://www.nationalgeographic.com/travel/article/the-best-restaurants-in-tulum"]],
  ["Food","ARCA","An open-air dinner restaurant on the beach road with a seasonal Mexican menu cooked over live fire.","https://arcatulum.com/","Carretera Tulum–Boca Paila, Km 7.6, Tulum Beach",["Michelin Guide","https://guide.michelin.com/us/en/quintana-roo/tulum_2069429/restaurant/arca-1208263"]],
  ["Beach","Playa Pescadores","A stretch of sand near the ruins with fishing boats and casual places for seafood along the shore.","https://www.destinosmx.com/en/tulum/destinations/playa-pescadores/","Beach strip south of the Tulum ruins",["XELA Tulum","https://www.xelatulum.com/en/blog/tulum-beach-guide-north-to-south"]],
  ["Beach","Playa Las Palmas","A quieter stretch of white sand south of Playa Paraíso, with little natural shade.","https://steller.co/p/playa-las-palmas-9KnBPfBB2YVNeg8ucYJD5n","Beach strip south of Playa Paraíso, Tulum",["Tourism Tulum","https://tourismtulum.com/one-day-in-tulum-itinerary"]],
  ["Nature","Cenote Escondido","A long, narrow open cenote surrounded by jungle, across Highway 307 from Cenote Cristal.","https://cenotecenote.com/cenotes/quintana-roo/tulum/cenote-escondido","Highway 307, southwest of Tulum",["Lonely Planet","https://www.lonelyplanet.com/articles/top-things-to-do-in-tulum"]],
  ["Nature","Cenote Dos Ojos","Two cavern pools in a large underwater cave system north of Tulum, popular for guided snorkelling.","https://cenotedosojos.mx/es/","Dos Ojos turnoff from Highway 307, north of Tulum",["Lonely Planet","https://www.lonelyplanet.com/articles/top-things-to-do-in-tulum"]],
  ["Nature","Cenote Taak Bi Ha","A roofed cenote near Dos Ojos where guided snorkelling takes you past rock formations and clear pools.","https://cenotetaakbiha.com/how-to-get-there/","Dos Ojos access road off Highway 307, north of Tulum",["Tulum Cenote Tours","https://www.tulumcenotestours.com/blog/best-tulum-cenotes-for-snorkeling/"]],
  ["Nature","Cenote Zacil-Ha","An open cenote with swimming platforms and pools beside it, close to Cenote Car Wash.","https://yourtulumconcierge.com/guide/things-to-do/cenotes/cenote-zacil-ha/","Carretera Tulum–Cobá, northwest of Tulum",["Tribu Tulum","https://www.tributulum.com/en/guide/naturaleza/cenotes-for-families-with-kids-tulum"]],
  ["Culture","Museo de la Costa Oriental","A museum in Parque del Jaguar tracing the Mexican Caribbean’s history, including Maya maritime trade.","https://lugares.inah.gob.mx/en/node/6424","Calle Yalku between Tahmul and Tulum, Parque del Jaguar"],
  ["Nature","Cenote Calavera","A small limestone cenote with several openings in the rock, just north of Tulum on the road to Cobá.","https://www.tulumcenotestours.com/cenote-calavera/","Carretera Tulum–Cobá, Tulum"],
  ["Nature","Cenote Cristal","An open jungle cenote with wooden platforms around the water, southwest of town.","https://cenotecenote.com/cenotes/quintana-roo/tulum/cenote-cristal","Highway 307, southwest of Tulum"],
  ["Nature","Casa Cenote","An open cenote through the Tankah mangroves, with kayaking and snorkelling where fresh and salt water meet.","https://visitatulum.com/en/cenotes/casa-cenote/","Tankah, Tulum"],
  ["Nature","Cenote Car Wash","Also called Aktun Ha, this broad open cenote by the road to Cobá has water lilies above a diving cavern.","https://www.divers.world/divesite/riviera-maya-cenote-region/carwash/","Carretera Tulum–Cobá, west of Tulum"],
  ["Essentials","Chedraui Selecto Tulum","A supermarket on Avenida Cobá for groceries, household supplies and pharmacy items.","https://playarealtors.co/tulum-shopping/","Avenida Cobá, Tulum"],
  ["Pharmacy","Farmacias YZA Plaza Real","A pharmacy in Plaza Real at the corner of Avenida Tulum and Escorpio Norte.","https://www.bupasalud.com.mx/sites/default/files/documentos/2026-05/central/Directorio%20ISES_mayo_2026.pdf#page=109","Avenida Tulum at Escorpio Norte, local 2, Tulum Centro"]
];
DESTINATIONS.find(destination => destination.id === 'tulum').places.push(...TULUM_GUIDE);

// Dietary listings and sourced map reference points. Coordinates may not identify entrances.
const VEGETARIAN = [
  [
    "tulum",
    "La Hoja Verde",
    "Plant-based Mexican dishes, vegetable bowls and fresh juices in Tulum Centro.",
    "https://lahojaverdetulum.com/"
  ],
  [
    "tulum",
    "Burrito Amor",
    "Casual burritos with vegetarian and vegan fillings in La Veleta; confirm tortilla ingredients.",
    "https://burrito-amor.com/index.php/en/location"
  ],
  [
    "riviera-maya",
    "BIO-Natural Playa del Carmen",
    "Vegetarian restaurant and organic market with plant-based breakfasts, bowls and burgers.",
    "https://bio-natural.mx/vegan-restaurant-playa-del-carmen/"
  ],
  [
    "riviera-maya",
    "La Cueva del Chango",
    "Garden-style Mexican restaurant offering a vegetarian and vegan menu; confirm current dishes.",
    "https://www.superfoodslife.com/best-vegan-restaurants-playa-del-carmen/"
  ],
  [
    "cozumel",
    "Vegan Barrio",
    "Fully plant-based Mexican food in downtown Cozumel, including tacos and traditional snacks.",
    "https://www.happycow.net/reviews/vegan-barrio-cozumel-328923"
  ],
  [
    "cozumel",
    "Nahual Plant Based Cuisine by Sol de Maple",
    "Vegan café serving tacos, enchiladas, burgers and desserts.",
    "https://www.happycow.net/reviews/nahual-plant-based-cuisine-by-sol-de-maple-cozumel-206835"
  ]
];
for (const [id,name,description,source] of VEGETARIAN) { const d=DESTINATIONS.find(x=>x.id===id); if(d&&!d.places.some(p=>p[1]===name)) d.places.push(['Vegetarian',name,description,source]); }
const PLACE_COORDS = {
  "DelCielo": [20.21239,-87.45836,"https://www.openstreetmap.org/node/4641933300"],
  "El Camello Jr.": [20.20807,-87.47147,"https://aroundus.com/p/172164520-el-camello-jr"],
  "ARCA": [20.14947,-87.45944,"https://guide.michelin.com/us/en/quintana-roo/tulum_2069429/restaurant/arca-1208263"],
  "Playa Pescadores": [20.20592,-87.43188,"https://mapcarta.com/35965584"],
  "Playa Las Palmas": [20.1984842,-87.4359668,"https://steller.co/p/playa-las-palmas-9KnBPfBB2YVNeg8ucYJD5n"],
  "Cenote Escondido": [20.19387,-87.4987,"https://www.openstreetmap.org/node/8072900195"],
  "Cenote Dos Ojos": [20.32473,-87.39061,"https://www.openstreetmap.org/node/732995989"],
  "Cenote Taak Bi Ha": [20.32469,-87.39354,"https://www.openstreetmap.org/node/5999853285"],
  "Cenote Zacil-Ha": [20.27441,-87.48831,"https://mapcarta.com/35966506"],
  "Museo de la Costa Oriental": [20.225912,-87.437844,"https://sic.cultura.gob.mx/ficha.php?table=museo&table_id=2454"],
  "Cenote Calavera": [20.2278,-87.458,"https://rivieramaya.guide/es/map/?place=cenote-nicte-ha"],
  "Cenote Cristal": [20.20031,-87.5006,"https://www.openstreetmap.org/node/4698101189"],
  "Casa Cenote": [20.26665,-87.39158,"https://www.openstreetmap.org/node/5012466221"],
  "Cenote Car Wash": [20.274,-87.4861,"https://www.divers.world/divesite/riviera-maya-cenote-region/carwash/"],
  "Chedraui Selecto Tulum": [20.211573,-87.449974,"https://maps.me/maps/country-mexico/city-tulum-297773961/"],
  "Farmacias YZA Plaza Real": [20.20823589,-87.4712,"https://http2.mlstatic.com/storage/cx-support-fcm-api/fcm-pub-os-prod/cx-support-mario-frontend/caortiz/farmaciayza_febrero_mpwallet.pdf#page=18"],
  "Antojitos La Chiapaneca": [20.21005,-87.466934,"https://maps.me/maps/country-mexico/city-tulum-297773961/"],
  "Palma Central": [20.2094,-87.47129,"https://www.openstreetmap.org/node/5492397121"],
  "ADO Tulum": [20.21061,-87.46502,"https://international.ado.com.mx/ado-bus/bus-station-guide/quintana-roo-and-the-mexican-caribbean-bus-stations?locale=en"],
  "Taquería Honorio": [
    20.21164,
    -87.45798,
    "https://maps.me/maps/country-mexico/city-tulum-297773961/"
  ],
  "Parque Dos Aguas": [
    20.210166,
    -87.463147,
    "https://lodeaqui.mx/en/guides/parque-dos-aguas-tulum-centro-domo-visita"
  ],
  "Batey Mojito & Guarapo Bar": [
    20.211752,
    -87.459274,
    "https://maps.me/maps/country-mexico/city-tulum-297773961/"
  ],
  "Gran Cenote": [
    20.24656,
    -87.46411,
    "https://mapcarta.com/N976101133"
  ],
  "Zona Arqueológica de Tulum": [
    20.21577,
    -87.42999,
    "https://maps.me/maps/country-mexico/city-tulum-297773961/"
  ],
  "Playa Paraíso": [
    20.20206,
    -87.432945,
    "https://maps.me/maps/country-mexico/city-tulum-297773961/"
  ],
  "Burrito Amor": [
    20.2011283,
    -87.4791857,
    "https://lodeaqui.mx/en/guides/burrito-amor-tulum-menu-tortillas-la-veleta"
  ],
  "Akumal Bay": [
    20.39511,
    -87.31367,
    "https://mapcarta.com/N1044554705"
  ],
  "Xpu-Há Beach": [
    20.4754,
    -87.25564,
    "https://mapcarta.com/N6699308988"
  ],
  "Punta Sur Eco Beach Park": [
    20.29246,
    -86.9587,
    "https://roatanquebecois.ca/croisieres/horaire-port-cozumel/"
  ],
  "Chankanaab": [
    20.44268,
    -86.99385,
    "https://roatanquebecois.ca/croisieres/horaire-port-cozumel/"
  ],
  "San Gervasio": [
    20.50106,
    -86.84678,
    "https://roatanquebecois.ca/croisieres/horaire-port-cozumel/"
  ],
  "Museo de la Isla de Cozumel": [
    20.51315,
    -86.94783,
    "https://roatanquebecois.ca/croisieres/horaire-port-cozumel/"
  ],
  "Playa Palancar": [
    20.36201,
    -87.02432,
    "https://roatanquebecois.ca/croisieres/horaire-port-cozumel/"
  ]
};
