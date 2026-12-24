'use strict';

(function (root, factory) {
    const catalog = factory();
    if (typeof module !== 'undefined' && module.exports) module.exports = catalog;
    root.ExpansionCatalog = catalog;
})(globalThis, function () {
    const packs = [
        { id: 'europe', name: 'Europe', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'asia', name: 'Asia', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'north-america', name: 'North America', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'south-america', name: 'South America', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'africa', name: 'Africa', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'oceania', name: 'Oceania', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'antarctica', name: 'Antarctica', priceMinor: 199, currency: 'GBP', oneTime: true },
        { id: 'careers', name: 'Careers', priceMinor: 500, currency: 'GBP', oneTime: true },
        { id: 'industrial-revolution', name: 'Industrial Revolution', priceMinor: 700, currency: 'GBP', oneTime: true },
        { id: 'corporate-empire', name: 'Corporate Empire', priceMinor: 500, currency: 'GBP', oneTime: true },
        { id: 'financial-district', name: 'Financial District', priceMinor: 199, currency: 'GBP', oneTime: true }
    ];

    const europe = [
        { id: 'paris', locationId: 'europe:paris', name: 'Paris', country: 'France', currency: 'EUR', entryFee: 32000, operatingCost: 1.18, wages: 1.25, demand: 1.2, tax: 1.1, growth: 1.12, competitors: ['Lumière Commerce', 'Seine Brands', 'Étoile Market'] },
        { id: 'berlin', locationId: 'europe:berlin', name: 'Berlin', country: 'Germany', currency: 'EUR', entryFee: 28000, operatingCost: 1.12, wages: 1.18, demand: 1.1, tax: 1.05, growth: 1.1, competitors: ['Spree Industries', 'Brandenburg Works', 'Kreuzberg Group'] },
        { id: 'madrid', locationId: 'europe:madrid', name: 'Madrid', country: 'Spain', currency: 'EUR', entryFee: 22000, operatingCost: 0.92, wages: 0.88, demand: 1.05, tax: 0.95, growth: 1.12, competitors: ['Sol Mercado', 'Castilla Commerce', 'Sierra Brands'] },
        { id: 'rome', locationId: 'europe:rome', name: 'Rome', country: 'Italy', currency: 'EUR', entryFee: 24000, operatingCost: 1.04, wages: 0.98, demand: 1.08, tax: 1.1, growth: 1.05, competitors: ['Forum Group', 'Tiber Trading', 'Via Italia Works'] },
        { id: 'amsterdam', locationId: 'europe:amsterdam', name: 'Amsterdam', country: 'Netherlands', currency: 'EUR', entryFee: 30000, operatingCost: 1.2, wages: 1.2, demand: 1.13, tax: 1.03, growth: 1.11, competitors: ['Canal Commerce', 'Oranje Industries', 'Harbour Brands'] },
        { id: 'brussels', locationId: 'europe:brussels', name: 'Brussels', country: 'Belgium', currency: 'EUR', entryFee: 26000, operatingCost: 1.1, wages: 1.1, demand: 1.04, tax: 1.05, growth: 1.07, competitors: ['Grand Place Group', 'Atomium Works', 'Lowlands Market'] },
        { id: 'zurich', locationId: 'europe:zurich', name: 'Zurich', country: 'Switzerland', currency: 'CHF', entryFee: 33000, operatingCost: 1.38, wages: 1.45, demand: 1.05, tax: 0.9, growth: 1.03, competitors: ['Limmat Holdings', 'Alpine Commerce', 'Helvetia Works'] },
        { id: 'vienna', locationId: 'europe:vienna', name: 'Vienna', country: 'Austria', currency: 'EUR', entryFee: 26000, operatingCost: 1.05, wages: 1.08, demand: 1.06, tax: 1, growth: 1.08, competitors: ['Danube Group', 'Ringstrasse Brands', 'Waltz Industries'] },
        { id: 'lisbon', locationId: 'europe:lisbon', name: 'Lisbon', country: 'Portugal', currency: 'EUR', entryFee: 18000, operatingCost: 0.9, wages: 0.86, demand: 1.04, tax: 0.95, growth: 1.13, competitors: ['Tejo Market', 'Atlantic Works', 'Lusitania Group'] },
        { id: 'stockholm', locationId: 'europe:stockholm', name: 'Stockholm', country: 'Sweden', currency: 'SEK', entryFee: 270000, operatingCost: 1.25, wages: 1.27, demand: 1.07, tax: 1.02, growth: 1.1, competitors: ['Nordic Ventures', 'Vasa Commerce', 'Archipelago Brands'] }
    ];

    const southAmerica = [
        { id: 'sao-paulo', locationId: 'south-america:sao-paulo', name: 'São Paulo', country: 'Brazil', currency: 'BRL', entryFee: 145000, operatingCost: 0.98, wages: 0.92, demand: 1.18, tax: 1.08, growth: 1.14, competitors: ['Atlântico Commerce', 'Brasil Works', 'Paulista Group'] },
        { id: 'rio-de-janeiro', locationId: 'south-america:rio-de-janeiro', name: 'Rio de Janeiro', country: 'Brazil', currency: 'BRL', entryFee: 132000, operatingCost: 1.02, wages: 0.94, demand: 1.12, tax: 1.08, growth: 1.1, competitors: ['Carioca Brands', 'Copacabana Trade', 'Rio Ventures'] },
        { id: 'brasilia', locationId: 'south-america:brasilia', name: 'Brasília', country: 'Brazil', currency: 'BRL', entryFee: 128000, operatingCost: 0.96, wages: 0.96, demand: 1.08, tax: 1.05, growth: 1.12, competitors: ['Planalto Holdings', 'Distrito Market', 'Federal Works'] },
        { id: 'buenos-aires', locationId: 'south-america:buenos-aires', name: 'Buenos Aires', country: 'Argentina', currency: 'ARS', entryFee: 1400000, operatingCost: 1.03, wages: 0.9, demand: 1.1, tax: 1.12, growth: 1.13, competitors: ['Pampa Commerce', 'Río de la Plata Brands', 'Argentine Works'] },
        { id: 'cordoba', locationId: 'south-america:cordoba', name: 'Córdoba', country: 'Argentina', currency: 'ARS', entryFee: 1180000, operatingCost: 0.94, wages: 0.86, demand: 1.02, tax: 1.1, growth: 1.1, competitors: ['Sierras Market', 'Central Argentina Group', 'Córdoba Industries'] },
        { id: 'santiago', locationId: 'south-america:santiago', name: 'Santiago', country: 'Chile', currency: 'CLP', entryFee: 24000000, operatingCost: 1.08, wages: 1.02, demand: 1.12, tax: 1.04, growth: 1.11, competitors: ['Andes Commerce', 'Pacífico Works', 'Santiago Brands'] },
        { id: 'bogota', locationId: 'south-america:bogota', name: 'Bogotá', country: 'Colombia', currency: 'COP', entryFee: 142000000, operatingCost: 0.92, wages: 0.84, demand: 1.14, tax: 1.06, growth: 1.15, competitors: ['Sabana Market', 'Andina Group', 'Bogotá Trading'] },
        { id: 'medellin', locationId: 'south-america:medellin', name: 'Medellín', country: 'Colombia', currency: 'COP', entryFee: 118000000, operatingCost: 0.88, wages: 0.82, demand: 1.1, tax: 1.04, growth: 1.16, competitors: ['Valle Works', 'Antioquia Commerce', 'Medellín Brands'] },
        { id: 'lima', locationId: 'south-america:lima', name: 'Lima', country: 'Peru', currency: 'PEN', entryFee: 122000, operatingCost: 0.9, wages: 0.86, demand: 1.12, tax: 1.03, growth: 1.14, competitors: ['Costa Market', 'Inca Works', 'Lima Brands'] },
        { id: 'montevideo', locationId: 'south-america:montevideo', name: 'Montevideo', country: 'Uruguay', currency: 'UYU', entryFee: 1500000, operatingCost: 1.04, wages: 1.05, demand: 1.06, tax: 1.02, growth: 1.08, competitors: ['Río Plata Trade', 'Montevideo Group', 'Uruguay Works'] },
        { id: 'quito', locationId: 'south-america:quito', name: 'Quito', country: 'Ecuador', currency: 'USD', entryFee: 32000, operatingCost: 0.88, wages: 0.82, demand: 1.08, tax: 1.03, growth: 1.12, competitors: ['Andean Market', 'Quito Commerce', 'Equator Works'] },
        { id: 'asuncion', locationId: 'south-america:asuncion', name: 'Asunción', country: 'Paraguay', currency: 'PYG', entryFee: 235000000, operatingCost: 0.84, wages: 0.78, demand: 1.04, tax: 0.98, growth: 1.13, competitors: ['Chaco Trade', 'Paraguay Works', 'Asunción Brands'] }
    ];

    const africa = [
        { id: 'johannesburg', locationId: 'africa:johannesburg', name: 'Johannesburg', country: 'South Africa', currency: 'ZAR', entryFee: 420000, operatingCost: 1.02, wages: 0.92, demand: 1.12, tax: 1.06, growth: 1.1, competitors: ['Johannesburg Holdings', 'Highveld Trade', 'Rainbow Works'] },
        { id: 'cape-town', locationId: 'africa:cape-town', name: 'Cape Town', country: 'South Africa', currency: 'ZAR', entryFee: 390000, operatingCost: 1.08, wages: 1.02, demand: 1.08, tax: 1.04, growth: 1.08, competitors: ['Cape Commerce', 'Table Bay Brands', 'Western Cape Group'] },
        { id: 'durban', locationId: 'africa:durban', name: 'Durban', country: 'South Africa', currency: 'ZAR', entryFee: 350000, operatingCost: 0.94, wages: 0.88, demand: 1.1, tax: 1.04, growth: 1.09, competitors: ['Indian Ocean Trade', 'Durban Industries', 'KwaZulu Works'] },
        { id: 'cairo', locationId: 'africa:cairo', name: 'Cairo', country: 'Egypt', currency: 'EGP', entryFee: 1450000, operatingCost: 0.9, wages: 0.76, demand: 1.16, tax: 1.08, growth: 1.14, competitors: ['Nile Commerce', 'Cairo Works', 'Pyramids Group'] },
        { id: 'alexandria', locationId: 'africa:alexandria', name: 'Alexandria', country: 'Egypt', currency: 'EGP', entryFee: 1280000, operatingCost: 0.88, wages: 0.74, demand: 1.1, tax: 1.06, growth: 1.12, competitors: ['Mediterra Trade', 'Alexandria Brands', 'Delta Industries'] },
        { id: 'lagos', locationId: 'africa:lagos', name: 'Lagos', country: 'Nigeria', currency: 'NGN', entryFee: 42000000, operatingCost: 0.86, wages: 0.72, demand: 1.18, tax: 1.1, growth: 1.16, competitors: ['Lagos Market', 'Atlantic Nigeria', 'West Coast Works'] },
        { id: 'abuja', locationId: 'africa:abuja', name: 'Abuja', country: 'Nigeria', currency: 'NGN', entryFee: 38000000, operatingCost: 0.84, wages: 0.74, demand: 1.08, tax: 1.08, growth: 1.12, competitors: ['Federal Capital Group', 'Aso Works', 'Abuja Commerce'] },
        { id: 'nairobi', locationId: 'africa:nairobi', name: 'Nairobi', country: 'Kenya', currency: 'KES', entryFee: 3800000, operatingCost: 0.88, wages: 0.78, demand: 1.14, tax: 1.05, growth: 1.15, competitors: ['Nairobi Ventures', 'Savanna Brands', 'Kenya Works'] },
        { id: 'mombasa', locationId: 'africa:mombasa', name: 'Mombasa', country: 'Kenya', currency: 'KES', entryFee: 3200000, operatingCost: 0.86, wages: 0.76, demand: 1.1, tax: 1.04, growth: 1.12, competitors: ['Ocean Trade', 'Mombasa Market', 'Coast Industries'] },
        { id: 'casablanca', locationId: 'africa:casablanca', name: 'Casablanca', country: 'Morocco', currency: 'MAD', entryFee: 280000, operatingCost: 0.92, wages: 0.82, demand: 1.12, tax: 1.04, growth: 1.11, competitors: ['Atlas Commerce', 'Casablanca Works', 'Maghreb Brands'] },
        { id: 'rabat', locationId: 'africa:rabat', name: 'Rabat', country: 'Morocco', currency: 'MAD', entryFee: 260000, operatingCost: 0.9, wages: 0.84, demand: 1.06, tax: 1.03, growth: 1.09, competitors: ['Bouregreg Trade', 'Rabat Holdings', 'Royal District Group'] },
        { id: 'accra', locationId: 'africa:accra', name: 'Accra', country: 'Ghana', currency: 'GHS', entryFee: 220000, operatingCost: 0.84, wages: 0.74, demand: 1.12, tax: 1.03, growth: 1.14, competitors: ['Gold Coast Works', 'Accra Brands', 'Tema Market'] },
        { id: 'addis-ababa', locationId: 'africa:addis-ababa', name: 'Addis Ababa', country: 'Ethiopia', currency: 'ETB', entryFee: 5600000, operatingCost: 0.82, wages: 0.68, demand: 1.1, tax: 1.02, growth: 1.16, competitors: ['Highland Trade', 'Addis Works', 'Abyssinia Group'] },
        { id: 'dar-es-salaam', locationId: 'africa:dar-es-salaam', name: 'Dar es Salaam', country: 'Tanzania', currency: 'TZS', entryFee: 68000000, operatingCost: 0.82, wages: 0.68, demand: 1.12, tax: 1.04, growth: 1.14, competitors: ['Zanzibar Trade', 'Dar Works', 'East Africa Brands'] },
        { id: 'kigali', locationId: 'africa:kigali', name: 'Kigali', country: 'Rwanda', currency: 'RWF', entryFee: 9200000, operatingCost: 0.8, wages: 0.66, demand: 1.08, tax: 1.02, growth: 1.17, competitors: ['Kigali Innovations', 'Green Hills Works', 'Rwanda Market'] },
        { id: 'dakar', locationId: 'africa:dakar', name: 'Dakar', country: 'Senegal', currency: 'XOF', entryFee: 9200000, operatingCost: 0.86, wages: 0.72, demand: 1.1, tax: 1.04, growth: 1.13, competitors: ['Atlantic Senegal', 'Dakar Works', 'Sahel Brands'] }
    ];

    const oceania = [
        { id:'sydney', locationId:'oceania:sydney', name:'Sydney', country:'Australia', currency:'AUD', entryFee:52000, operatingCost:1.18, wages:1.2, demand:1.16,tax:1.02,growth:1.1,competitors:['Harbour Holdings','Sydney Works','Pacific Brands'] },
        { id:'melbourne', locationId:'oceania:melbourne', name:'Melbourne', country:'Australia', currency:'AUD', entryFee:48000, operatingCost:1.12,wages:1.16,demand:1.14,tax:1.02,growth:1.11,competitors:['Southern Commerce','Melbourne Industries','Yarra Group'] },
        { id:'brisbane', locationId:'oceania:brisbane', name:'Brisbane', country:'Australia', currency:'AUD', entryFee:42000, operatingCost:1.02,wages:1.08,demand:1.12,tax:1,growth:1.13,competitors:['Sunshine Trade','Brisbane Works','Queensland Brands'] },
        { id:'perth', locationId:'oceania:perth', name:'Perth', country:'Australia', currency:'AUD', entryFee:46000, operatingCost:1.08,wages:1.12,demand:1.1,tax:1,growth:1.12,competitors:['Swan Industries','Western Trade','Perth Holdings'] },
        { id:'adelaide', locationId:'oceania:adelaide', name:'Adelaide', country:'Australia', currency:'AUD', entryFee:39000, operatingCost:0.98,wages:1,demand:1.06,tax:0.98,growth:1.09,competitors:['Festival Brands','Adelaide Works','South Coast Group'] },
        { id:'canberra', locationId:'oceania:canberra', name:'Canberra', country:'Australia', currency:'AUD', entryFee:44000, operatingCost:1.06,wages:1.14,demand:1.04,tax:1,growth:1.06,competitors:['Capital Commerce','Canberra Industries','Parliament Works'] },
        { id:'gold-coast', locationId:'oceania:gold-coast', name:'Gold Coast', country:'Australia', currency:'AUD', entryFee:41000, operatingCost:1.04,wages:1.08,demand:1.15,tax:1,growth:1.14,competitors:['Gold Coast Resorts','Coastal Brands','Surfers Trade'] },
        { id:'auckland', locationId:'oceania:auckland', name:'Auckland', country:'New Zealand', currency:'NZD', entryFee:62000, operatingCost:1.14,wages:1.16,demand:1.14,tax:1.03,growth:1.11,competitors:['Auckland Works','Harbour Brands','Kiwi Holdings'] },
        { id:'wellington', locationId:'oceania:wellington', name:'Wellington', country:'New Zealand', currency:'NZD', entryFee:58000, operatingCost:1.1,wages:1.14,demand:1.08,tax:1.03,growth:1.08,competitors:['Wellington Commerce','Rangatira Works','Capital Brands'] },
        { id:'christchurch', locationId:'oceania:christchurch', name:'Christchurch', country:'New Zealand', currency:'NZD', entryFee:52000, operatingCost:1.02,wages:1.08,demand:1.1,tax:1.02,growth:1.1,competitors:['Canterbury Trade','Christchurch Industries','Southern Alps Group'] },
        { id:'hamilton', locationId:'oceania:hamilton', name:'Hamilton', country:'New Zealand', currency:'NZD', entryFee:46000, operatingCost:0.96,wages:1.02,demand:1.06,tax:1,growth:1.09,competitors:['Waikato Works','Hamilton Brands','River Trade'] },
        { id:'suva', locationId:'oceania:suva', name:'Suva', country:'Fiji', currency:'FJD', entryFee:78000, operatingCost:0.92,wages:0.86,demand:1.08,tax:1.02,growth:1.12,competitors:['Pacific Fiji','Suva Trade','Coral Works'] },
        { id:'port-moresby', locationId:'oceania:port-moresby', name:'Port Moresby', country:'Papua New Guinea', currency:'PGK', entryFee:105000, operatingCost:1.18,wages:1.08,demand:1.04,tax:1.08,growth:1.1,competitors:['Papua Commerce','Port Moresby Works','Highlands Trade'] }
    ];
    const careerGroups = [
        ['Technology',['Smartphone manufacturer','Laptop manufacturer','Desktop computer manufacturer','Tablet manufacturer','Smartwatch manufacturer','Computer processor manufacturer','Graphics card manufacturer','Monitor manufacturer','Keyboard manufacturer','Computer mouse manufacturer']],
        ['Consumer electronics',['Television manufacturer','Speaker manufacturer','Headphone manufacturer','Camera manufacturer','Projector manufacturer','Radio manufacturer','Games console manufacturer','Controller manufacturer','Printer manufacturer','Smart home device manufacturer']],
        ['Automotive',['Car manufacturer','Electric vehicle manufacturer','Van manufacturer','Lorry manufacturer','Bus manufacturer','Motorcycle manufacturer','Bicycle manufacturer','Electric bicycle manufacturer','Caravan manufacturer','Motorhome manufacturer']],
        ['Vehicle components',['Tyre manufacturer','Alloy wheel manufacturer','Vehicle seat manufacturer','Engine manufacturer','Gearbox manufacturer','Windscreen manufacturer','Car battery manufacturer','Vehicle lighting manufacturer','Suspension manufacturer','Radiator manufacturer']],
        ['Clothing',['T-shirt manufacturer','Hoodie manufacturer','Jeans manufacturer','Jacket manufacturer','Suit manufacturer','Dress manufacturer','Sportswear manufacturer','School uniform manufacturer','Workwear manufacturer','Sock manufacturer']],
        ['Fashion accessories',['Trainer manufacturer','Boot manufacturer','Handbag manufacturer','Backpack manufacturer','Wallet manufacturer','Belt manufacturer','Watch manufacturer','Jewellery manufacturer','Sunglasses manufacturer','Hat manufacturer']],
        ['Food production',['Bakery','Chocolate manufacturer','Biscuit manufacturer','Crisp manufacturer','Breakfast cereal manufacturer','Pasta manufacturer','Pizza manufacturer','Ice cream manufacturer','Cheese manufacturer','Yoghurt manufacturer']],
        ['Drinks',['Bottled water producer','Fruit juice manufacturer','Smoothie manufacturer','Soft drink manufacturer','Tea producer','Coffee roaster','Milk producer','Milkshake manufacturer','Hot chocolate manufacturer','Flavoured water manufacturer']],
        ['Furniture',['Sofa manufacturer','Bed manufacturer','Mattress manufacturer','Desk manufacturer','Office chair manufacturer','Dining table manufacturer','Wardrobe manufacturer','Bookshelf manufacturer','Kitchen cabinet manufacturer','Garden furniture manufacturer']],
        ['Household appliances',['Refrigerator manufacturer','Freezer manufacturer','Washing machine manufacturer','Tumble dryer manufacturer','Dishwasher manufacturer','Oven manufacturer','Microwave manufacturer','Kettle manufacturer','Toaster manufacturer','Vacuum cleaner manufacturer']],
        ['Construction materials',['Brick manufacturer','Cement manufacturer','Concrete manufacturer','Roofing tile manufacturer','Window manufacturer','Door manufacturer','Flooring manufacturer','Insulation manufacturer','Plasterboard manufacturer','Wallpaper manufacturer']],
        ['Sports equipment',['Football manufacturer','Basketball manufacturer','Tennis racket manufacturer','Golf club manufacturer','Cricket bat manufacturer','Treadmill manufacturer','Exercise bike manufacturer','Swimming equipment manufacturer','Gym equipment manufacturer','Sports helmet manufacturer']],
        ['Toys and entertainment',['Building block manufacturer','Board game manufacturer','Puzzle manufacturer','Model railway manufacturer','Toy car manufacturer','Teddy bear manufacturer','Doll manufacturer','Remote-controlled toy manufacturer','Playing card manufacturer','Collectible figure manufacturer']],
        ['Digital products',['Video game developer','Mobile app developer','Business software developer','AI software developer','Website template developer','Cybersecurity software developer','Digital publishing company','Online course creator','Graphic design asset creator','Virtual reality software developer']],
        ['Personal care',['Shampoo manufacturer','Conditioner manufacturer','Soap manufacturer','Toothpaste manufacturer','Toothbrush manufacturer','Moisturiser manufacturer','Perfume manufacturer','Deodorant manufacturer','Hairbrush manufacturer','Bath product manufacturer']],
        ['Stationery and office supplies',['Pen manufacturer','Pencil manufacturer','Notebook manufacturer','Paper manufacturer','Folder manufacturer','Envelope manufacturer','Whiteboard manufacturer','Stapler manufacturer','Calculator manufacturer','Art supply manufacturer']],
        ['Energy and sustainability',['Solar panel manufacturer','Wind turbine manufacturer','Home battery manufacturer','Electric vehicle charger manufacturer','Heat pump manufacturer','LED lighting manufacturer','Solar inverter manufacturer','Water filtration equipment manufacturer','Recycled plastic product manufacturer','Energy meter manufacturer']],
        ['Transport and engineering',['Passenger aircraft manufacturer','Helicopter manufacturer','Train manufacturer','Tram manufacturer','Ferry manufacturer','Yacht manufacturer','Cargo ship manufacturer','Shipping container manufacturer','Forklift manufacturer','Agricultural tractor manufacturer']],
        ['Musical instruments',['Guitar manufacturer','Piano manufacturer','Drum manufacturer','Violin manufacturer','Trumpet manufacturer','Saxophone manufacturer','Flute manufacturer','Synthesiser manufacturer','Microphone manufacturer','Amplifier manufacturer']],
        ['Industrial equipment',['Conveyor belt manufacturer','Industrial robot manufacturer','Packaging machinery manufacturer','3D printer manufacturer','Industrial pump manufacturer','Electric motor manufacturer','Refrigeration equipment manufacturer','Water treatment equipment manufacturer','Commercial laundry equipment manufacturer','Agricultural harvesting machinery manufacturer']]
    ];
    const careers = careerGroups.flatMap(([group,names])=>names.map((name,index)=>({
        id:'career-'+String(careerGroups.findIndex(g=>g[0]===group)*10+index+1).padStart(3,'0'),
        name,group,operatingCost:1200+(index*180),margin:0.18+(index%5)*0.025,demand:0.8+(index%7)*0.05
    })));
    return { packs, europe, southAmerica, africa, oceania, careerGroups, careers };
});
