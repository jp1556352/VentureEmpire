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

    const northAmerica = [
        { id: 'new-york', locationId: 'north-america:new-york', name: 'New York', country: 'United States', currency: 'USD', entryFee: 52000, operatingCost: 1.32, wages: 1.38, demand: 1.22, tax: 1.12, growth: 1.11, competitors: ['Empire Commerce', 'Hudson Brands', 'Wall Street Works'] },
        { id: 'los-angeles', locationId: 'north-america:los-angeles', name: 'Los Angeles', country: 'United States', currency: 'USD', entryFee: 48000, operatingCost: 1.28, wages: 1.32, demand: 1.18, tax: 1.08, growth: 1.13, competitors: ['Pacific Studios', 'Silver Screen Brands', 'West Coast Works'] },
        { id: 'chicago', locationId: 'north-america:chicago', name: 'Chicago', country: 'United States', currency: 'USD', entryFee: 40000, operatingCost: 1.12, wages: 1.15, demand: 1.14, tax: 1.1, growth: 1.08, competitors: ['Lakefront Industries', 'Windy City Group', 'Prairie Commerce'] },
        { id: 'houston', locationId: 'north-america:houston', name: 'Houston', country: 'United States', currency: 'USD', entryFee: 38000, operatingCost: 1.05, wages: 1.06, demand: 1.12, tax: 0.96, growth: 1.1, competitors: ['Bayou Energy', 'Lone Star Works', 'Gulf Commerce'] },
        { id: 'miami', locationId: 'north-america:miami', name: 'Miami', country: 'United States', currency: 'USD', entryFee: 36000, operatingCost: 1.1, wages: 1.08, demand: 1.16, tax: 0.98, growth: 1.12, competitors: ['Atlantic Coast Group', 'Sunrise Brands', 'Coral Market'] },
        { id: 'seattle', locationId: 'north-america:seattle', name: 'Seattle', country: 'United States', currency: 'USD', entryFee: 44000, operatingCost: 1.24, wages: 1.28, demand: 1.15, tax: 1.06, growth: 1.14, competitors: ['Rainier Industries', 'Cascade Commerce', 'Puget Brands'] },
        { id: 'boston', locationId: 'north-america:boston', name: 'Boston', country: 'United States', currency: 'USD', entryFee: 43000, operatingCost: 1.22, wages: 1.26, demand: 1.13, tax: 1.08, growth: 1.09, competitors: ['Beacon Group', 'Harbour Works', 'Commonwealth Brands'] },
        { id: 'san-francisco', locationId: 'north-america:san-francisco', name: 'San Francisco', country: 'United States', currency: 'USD', entryFee: 56000, operatingCost: 1.42, wages: 1.48, demand: 1.25, tax: 1.15, growth: 1.16, competitors: ['Golden Gate Tech', 'Bay Commerce', 'Silicon Works'] },
        { id: 'dallas', locationId: 'north-america:dallas', name: 'Dallas', country: 'United States', currency: 'USD', entryFee: 39000, operatingCost: 1.02, wages: 1.04, demand: 1.12, tax: 0.94, growth: 1.11, competitors: ['Metroplex Group', 'Texas Trade', 'Magnolia Industries'] },
        { id: 'washington-dc', locationId: 'north-america:washington-dc', name: 'Washington DC', country: 'United States', currency: 'USD', entryFee: 46000, operatingCost: 1.18, wages: 1.22, demand: 1.1, tax: 1.05, growth: 1.07, competitors: ['Capitol Commerce', 'Potomac Brands', 'Federal Works'] },
        { id: 'toronto', locationId: 'north-america:toronto', name: 'Toronto', country: 'Canada', currency: 'CAD', entryFee: 54000, operatingCost: 1.18, wages: 1.22, demand: 1.16, tax: 1.06, growth: 1.1, competitors: ['Maple Industries', 'Lake Ontario Group', 'CN Tower Brands'] },
        { id: 'vancouver', locationId: 'north-america:vancouver', name: 'Vancouver', country: 'Canada', currency: 'CAD', entryFee: 50000, operatingCost: 1.16, wages: 1.18, demand: 1.12, tax: 1.02, growth: 1.12, competitors: ['Pacific Maple', 'Coastal Works', 'Rainforest Commerce'] },
        { id: 'montreal', locationId: 'north-america:montreal', name: 'Montreal', country: 'Canada', currency: 'CAD', entryFee: 46000, operatingCost: 1.08, wages: 1.1, demand: 1.1, tax: 1.04, growth: 1.08, competitors: ['Saint-Laurent Group', 'Quebec Works', 'Habitat Brands'] },
        { id: 'ottawa', locationId: 'north-america:ottawa', name: 'Ottawa', country: 'Canada', currency: 'CAD', entryFee: 42000, operatingCost: 1.04, wages: 1.08, demand: 1.04, tax: 1.01, growth: 1.05, competitors: ['Capital Hill Group', 'Rideau Commerce', 'National Works'] },
        { id: 'calgary', locationId: 'north-america:calgary', name: 'Calgary', country: 'Canada', currency: 'CAD', entryFee: 44000, operatingCost: 1.06, wages: 1.12, demand: 1.08, tax: 0.99, growth: 1.09, competitors: ['Bow River Industries', 'Prairie Energy', 'Foothills Brands'] },
        { id: 'mexico-city', locationId: 'north-america:mexico-city', name: 'Mexico City', country: 'Mexico', currency: 'MXN', entryFee: 680000, operatingCost: 0.88, wages: 0.82, demand: 1.18, tax: 1.04, growth: 1.15, competitors: ['Azteca Commerce', 'Valle Brands', 'Metropolitano Works'] },
        { id: 'guadalajara', locationId: 'north-america:guadalajara', name: 'Guadalajara', country: 'Mexico', currency: 'MXN', entryFee: 540000, operatingCost: 0.82, wages: 0.78, demand: 1.12, tax: 0.98, growth: 1.14, competitors: ['Tapatío Industries', 'Jalisco Group', 'Perla Market'] },
        { id: 'monterrey', locationId: 'north-america:monterrey', name: 'Monterrey', country: 'Mexico', currency: 'MXN', entryFee: 590000, operatingCost: 0.84, wages: 0.82, demand: 1.14, tax: 1, growth: 1.13, competitors: ['Sierra Commerce', 'Cerro Brands', 'Nuevo León Works'] }
    ];

    return { packs, europe, northAmerica };
});
