const DESTINATIONS = [
{id:'tulum',name:'Tulum',region:'Mexico · Quintana Roo',tag:'Street food, ruins & cenotes',color:'#176c69',intro:'Explore the walkable town centre, coastal archaeological sites and freshwater swimming holes. The hotel zone is separate from downtown and generally more expensive.',bbox:'-87.51,20.15,-87.36,20.28',places:[['Food','Taquería Honorio','Yucatán-style breakfast and lunch tacos.'],['Food','Antojitos La Chiapaneca','Local tacos and Mexican snacks.'],['Food','Parque Dos Aguas','Public square and nearby street-food stalls; explore in the evening.'],['Food','Palma Central','Outdoor food-truck market; check events.'],['Nightlife','Batey Mojito & Guarapo Bar','Casual live music venue; check current hours.'],['Nightlife','La Guarida','Downtown bar; check current events.'],['Nature','Gran Cenote','Freshwater swimming and snorkelling; confirm access rules.'],['Nature','Parque del Jaguar','Coastal nature and heritage area; check entry arrangements.','https://www.gob.mx/cultura/prensa/288222'],['Culture','Zona Arqueológica de Tulum','Maya ruins overlooking the Caribbean.','https://www.inah.gob.mx/zonas/99-zona-arqueologica-de-tulum'],['Beach','Playa Paraíso','Sandy Caribbean beach; check access and conditions.'],['Essentials','Banamex Tulum','Look for a bank-operated ATM and confirm the displayed fee.'],['Essentials','ADO Tulum','Intercity bus terminal; check departure times.','https://www.ado.com.mx/'],['Essentials','Car rental Tulum','Compare total price including liability coverage and deposit.']]},
{id:'riviera-maya',name:'Riviera Maya',region:'Mexico · Caribbean coast',tag:'Beaches, wildlife & coastal towns',color:'#8a633c',intro:'A coastal corridor of beaches, small towns and ecological attractions. Plan around Highway 307 and allow extra time for transfers.',bbox:'-87.36,20.32,-87.01,20.67',places:[['Nature','Akumal Bay','Guided sea-turtle snorkelling; follow protected-area rules and never touch wildlife.'],['Beach','Xpu-Há Beach','Beach clubs and sandy coastline; verify access fees.'],['Nature','Aktun Chen','Caves and nature activities; verify tour requirements.'],['Nature','Sian Ka’an Biosphere Reserve','Protected wetlands and wildlife; consider a licensed guided tour.'],['Culture','Playa del Carmen Quinta Avenida','Pedestrian shopping and dining area.'],['Food','Mercado Municipal Playa del Carmen','Explore local food and market stalls.'],['Nightlife','Calle 12 Playa del Carmen','Nightlife district; confirm venues and schedules.'],['Essentials','ADO Playa del Carmen','Bus connections to other regional destinations.','https://www.ado.com.mx/'],['Essentials','Playa del Carmen ferry terminal','Passenger ferries to Cozumel; compare operators and schedules.','https://turismo.cozumel.gob.mx/planea-tu-viaje/']]},
{id:'cozumel',name:'Cozumel',region:'Mexico · Caribbean island',tag:'Reefs, lagoons & island wildlife',color:'#386f91',intro:'Take the ferry from Playa del Carmen and explore the island’s reefs, protected lagoons and cultural sites. Wildlife sightings are never guaranteed.',bbox:'-87.05,20.24,-86.73,20.64',places:[['Nature','Punta Sur Eco Beach Park','Coastal nature reserve with lagoons, reef and wildlife viewing.','https://cozumelparks.com/en/punta_sur/'],['Nature','El Cielo Cozumel','Guided snorkelling area known for starfish and marine life; choose responsible operators.'],['Nature','Chankanaab','Marine park with beach and snorkelling options.','https://cozumelparks.com/tickets'],['Culture','San Gervasio','Archaeological site surrounded by forest.','https://cozumelparks.com/tickets?parque=san-gervasio'],['Culture','Museo de la Isla de Cozumel','Island history and heritage.','https://cozumelparks.com/tickets'],['Food','Mercado Municipal Cozumel','Local market and casual Mexican food.'],['Beach','Playa Palancar','Beach and reef excursions; check access terms.'],['Essentials','Muelle Fiscal San Miguel de Cozumel','Passenger ferry arrivals and departures.','https://turismo.cozumel.gob.mx/planea-tu-viaje/'],['Essentials','Bank ATM San Miguel de Cozumel','Look for bank-operated ATMs and check posted fees.']]}
];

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
