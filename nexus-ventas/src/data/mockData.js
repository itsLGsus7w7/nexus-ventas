export const PRODUCTS = [
  { id: 1, name: 'Manzana Roja', code: '001', price: 12.00, category: 'Frutas', perishable: true },
  { id: 2, name: 'Plátano', code: '002', price: 8.50, category: 'Frutas', perishable: true },
  { id: 3, name: 'Jitomate', code: '003', price: 18.00, category: 'Verduras', perishable: true },
  { id: 4, name: 'Cebolla', code: '004', price: 14.00, category: 'Verduras', perishable: true },
  { id: 5, name: 'Leche Lala 1L', code: '005', price: 24.50, category: 'Lácteos', perishable: true },
  { id: 6, name: 'Agua 1.5L', code: '006', price: 15.00, category: 'Bebidas', perishable: false },
  { id: 7, name: 'Coca-Cola 600ml', code: '007', price: 18.00, category: 'Bebidas', perishable: false },
  { id: 8, name: 'Pan Bimbo', code: '008', price: 32.00, category: 'Panadería', perishable: true },
  { id: 9, name: 'Sabritas Original', code: '009', price: 19.00, category: 'Botanas', perishable: false },
  { id: 10, name: 'Jabón Dove', code: '010', price: 28.00, category: 'Higiene', perishable: false },
  { id: 11, name: 'Papel Higiénico', code: '011', price: 45.00, category: 'Higiene', perishable: false },
  { id: 12, name: 'Frijol 1kg', code: '012', price: 38.00, category: 'Abarrotes', perishable: false },
  { id: 13, name: 'Arroz 1kg', code: '013', price: 26.00, category: 'Abarrotes', perishable: false },
  { id: 14, name: 'Azúcar 1kg', code: '014', price: 22.00, category: 'Abarrotes', perishable: false },
  { id: 15, name: 'Aguacate', code: '015', price: 15.00, category: 'Frutas', perishable: true },
];

export const CATEGORIES = ['Todas', 'Frutas', 'Verduras', 'Lácteos', 'Bebidas', 'Panadería', 'Botanas', 'Higiene', 'Abarrotes'];

export const SALES_TODAY = [
  {
    id: 'V-001',
    time: '09:14',
    items: [
      { name: 'Manzana Roja', qty: 2, price: 12.00 },
      { name: 'Leche Lala 1L', qty: 1, price: 24.50 },
    ],
    total: 48.50,
    paid: 50.00,
    change: 1.50,
    method: 'Efectivo',
  },
  {
    id: 'V-002',
    time: '10:32',
    items: [
      { name: 'Coca-Cola 600ml', qty: 3, price: 18.00 },
      { name: 'Sabritas Original', qty: 2, price: 19.00 },
    ],
    total: 92.00,
    paid: 100.00,
    change: 8.00,
    method: 'Efectivo',
  },
  {
    id: 'V-003',
    time: '11:05',
    items: [
      { name: 'Jitomate', qty: 1, price: 18.00 },
      { name: 'Cebolla', qty: 1, price: 14.00 },
      { name: 'Aguacate', qty: 3, price: 15.00 },
    ],
    total: 77.00,
    paid: 77.00,
    change: 0.00,
    method: 'Tarjeta',
  },
];
