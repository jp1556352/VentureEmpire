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

    return { packs, europe };
});
