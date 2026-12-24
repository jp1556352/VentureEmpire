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
        { id: 'sao-paulo', locationId: 'south-america:sao-paulo', name: 'São Paulo', country: 'Brazil', currency: 'BRL', entryFee: 180000, operatingCost: 1.08, wages: 0.92, demand: 1.16, tax: 1.12, growth: 1.14, inflation: 1.06, purchasingPower: 0.96, industries: ['Retail', 'Technology', 'Manufacturing'], logistics: { shippingCost: 1.12, deliveryWeeks: 2, customs: 1.08, reliability: 0.92 }, competitors: ['Paulista Commerce', 'Aurora Brasil', 'Atlântico Works'] },
        { id: 'rio-de-janeiro', locationId: 'south-america:rio-de-janeiro', name: 'Rio de Janeiro', country: 'Brazil', currency: 'BRL', entryFee: 155000, operatingCost: 1.12, wages: 0.95, demand: 1.1, tax: 1.12, growth: 1.1, inflation: 1.06, purchasingPower: 0.94, industries: ['Tourism', 'Entertainment', 'Retail'], logistics: { shippingCost: 1.1, deliveryWeeks: 2, customs: 1.08, reliability: 0.91 }, competitors: ['Carioca Brands', 'Copacabana Group', 'Selva Industries'] },
        { id: 'brasilia', locationId: 'south-america:brasilia', name: 'Brasília', country: 'Brazil', currency: 'BRL', entryFee: 140000, operatingCost: 1.04, wages: 1.02, demand: 1.05, tax: 1.08, growth: 1.08, inflation: 1.05, purchasingPower: 0.98, industries: ['Government services', 'Technology', 'Construction'], logistics: { shippingCost: 1.14, deliveryWeeks: 2, customs: 1.08, reliability: 0.9 }, competitors: ['Planalto Works', 'Distrito Market', 'Brasília Holdings'] },
        { id: 'buenos-aires', locationId: 'south-america:buenos-aires', name: 'Buenos Aires', country: 'Argentina', currency: 'ARS', entryFee: 9000000, operatingCost: 1.05, wages: 0.88, demand: 1.12, tax: 1.1, growth: 1.08, inflation: 1.18, purchasingPower: 0.88, industries: ['Fashion', 'Food & Drink', 'Technology'], logistics: { shippingCost: 1.18, deliveryWeeks: 3, customs: 1.16, reliability: 0.86 }, competitors: ['Pampa Commerce', 'Río Plata Brands', 'Sol Argentino'] },
        { id: 'cordoba', locationId: 'south-america:cordoba', name: 'Córdoba', country: 'Argentina', currency: 'ARS', entryFee: 5200000, operatingCost: 0.96, wages: 0.82, demand: 1.08, tax: 1.06, growth: 1.09, inflation: 1.16, purchasingPower: 0.86, industries: ['Automotive', 'Agriculture', 'Technology'], logistics: { shippingCost: 1.16, deliveryWeeks: 3, customs: 1.14, reliability: 0.87 }, competitors: ['Sierra Córdoba', 'Pampa Industries', 'Andina Works'] },
        { id: 'santiago', locationId: 'south-america:santiago', name: 'Santiago', country: 'Chile', currency: 'CLP', entryFee: 18000000, operatingCost: 1.1, wages: 1.08, demand: 1.1, tax: 1.03, growth: 1.12, inflation: 1.04, purchasingPower: 1.03, industries: ['Mining', 'Financial services', 'Technology'], logistics: { shippingCost: 1.14, deliveryWeeks: 2, customs: 1.06, reliability: 0.94 }, competitors: ['Cordillera Group', 'Andes Commerce', 'Pacífico Works'] },
        { id: 'bogota', locationId: 'south-america:bogota', name: 'Bogotá', country: 'Colombia', currency: 'COP', entryFee: 72000000, operatingCost: 0.9, wages: 0.78, demand: 1.12, tax: 1.08, growth: 1.13, inflation: 1.07, purchasingPower: 0.9, industries: ['Technology', 'Retail', 'Coffee'], logistics: { shippingCost: 1.16, deliveryWeeks: 3, customs: 1.1, reliability: 0.88 }, competitors: ['Sabana Market', 'Colibrí Group', 'Andes Colombia'] },
        { id: 'medellin', locationId: 'south-america:medellin', name: 'Medellín', country: 'Colombia', currency: 'COP', entryFee: 52000000, operatingCost: 0.86, wages: 0.74, demand: 1.09, tax: 1.05, growth: 1.15, inflation: 1.07, purchasingPower: 0.88, industries: ['Manufacturing', 'Fashion', 'Technology'], logistics: { shippingCost: 1.18, deliveryWeeks: 3, customs: 1.1, reliability: 0.87 }, competitors: ['Valle Group', 'Medellín Works', 'Montaña Brands'] },
        { id: 'lima', locationId: 'south-america:lima', name: 'Lima', country: 'Peru', currency: 'PEN', entryFee: 65000, operatingCost: 0.88, wages: 0.76, demand: 1.08, tax: 1.02, growth: 1.11, inflation: 1.05, purchasingPower: 0.91, industries: ['Mining', 'Food & Drink', 'Logistics'], logistics: { shippingCost: 1.2, deliveryWeeks: 3, customs: 1.12, reliability: 0.88 }, competitors: ['Costa Market', 'Inca Industries', 'Pacífico Perú'] },
        { id: 'montevideo', locationId: 'south-america:montevideo', name: 'Montevideo', country: 'Uruguay', currency: 'UYU', entryFee: 1500000, operatingCost: 1.18, wages: 1.1, demand: 1.04, tax: 1.07, growth: 1.06, inflation: 1.05, purchasingPower: 1.02, industries: ['Agriculture', 'Technology', 'Financial services'], logistics: { shippingCost: 1.12, deliveryWeeks: 2, customs: 1.06, reliability: 0.93 }, competitors: ['Río Uruguay', 'Montevideo Works', 'Plata Commerce'] },
        { id: 'quito', locationId: 'south-america:quito', name: 'Quito', country: 'Ecuador', currency: 'USD', entryFee: 26000, operatingCost: 0.84, wages: 0.72, demand: 1.06, tax: 1.01, growth: 1.09, inflation: 1.03, purchasingPower: 0.89, industries: ['Agriculture', 'Manufacturing', 'Tourism'], logistics: { shippingCost: 1.22, deliveryWeeks: 3, customs: 1.13, reliability: 0.86 }, competitors: ['Quito Highlands', 'Equator Works', 'Pichincha Market'] },
        { id: 'asuncion', locationId: 'south-america:asuncion', name: 'Asunción', country: 'Paraguay', currency: 'PYG', entryFee: 95000000, operatingCost: 0.82, wages: 0.68, demand: 1.1, tax: 0.96, growth: 1.16, inflation: 1.04, purchasingPower: 0.87, industries: ['Agriculture', 'Energy', 'Logistics'], logistics: { shippingCost: 1.24, deliveryWeeks: 3, customs: 1.14, reliability: 0.85 }, competitors: ['Guaraní Group', 'Paraná Industries', 'Asunción Market'] }
    ];

    return { packs, europe, southAmerica };
});
