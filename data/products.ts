import type { Product } from '@/types'

export const products: Product[] = [
  // Frutas y verduras
  { id: 'p001', name: 'Tomate rama', brand: 'Mercadona', category: 'frutas-verduras', price: 1.99, unit: 'kg' },
  { id: 'p002', name: 'Cebolla', brand: 'Mercadona', category: 'frutas-verduras', price: 0.99, unit: 'kg' },
  { id: 'p003', name: 'Ajo', brand: 'Mercadona', category: 'frutas-verduras', price: 1.49, unit: 'ud' },
  { id: 'p004', name: 'Pimiento rojo', brand: 'Mercadona', category: 'frutas-verduras', price: 1.79, unit: 'kg' },
  { id: 'p005', name: 'Pimiento verde', brand: 'Mercadona', category: 'frutas-verduras', price: 1.29, unit: 'kg' },
  { id: 'p006', name: 'Zanahoria', brand: 'Mercadona', category: 'frutas-verduras', price: 0.89, unit: 'kg' },
  { id: 'p007', name: 'Patata', brand: 'Mercadona', category: 'frutas-verduras', price: 1.19, unit: 'kg' },
  { id: 'p008', name: 'Lechuga romana', brand: 'Mercadona', category: 'frutas-verduras', price: 0.89, unit: 'ud' },
  { id: 'p009', name: 'Espinacas baby', brand: 'Hacendado', category: 'frutas-verduras', price: 1.49, unit: 'pack' },
  { id: 'p010', name: 'Brócoli', brand: 'Mercadona', category: 'frutas-verduras', price: 1.39, unit: 'ud' },
  { id: 'p011', name: 'Calabacín', brand: 'Mercadona', category: 'frutas-verduras', price: 1.49, unit: 'kg' },
  { id: 'p012', name: 'Berenjena', brand: 'Mercadona', category: 'frutas-verduras', price: 1.59, unit: 'kg' },
  { id: 'p013', name: 'Limón', brand: 'Mercadona', category: 'frutas-verduras', price: 0.99, unit: 'kg' },
  { id: 'p014', name: 'Plátano', brand: 'Mercadona', category: 'frutas-verduras', price: 1.29, unit: 'kg' },
  { id: 'p015', name: 'Manzana golden', brand: 'Mercadona', category: 'frutas-verduras', price: 1.79, unit: 'kg' },

  // Carnes y pescados
  { id: 'p020', name: 'Pechuga de pollo', brand: 'Mercadona', category: 'carnes-pescados', price: 6.99, unit: 'kg' },
  { id: 'p021', name: 'Muslos de pollo', brand: 'Mercadona', category: 'carnes-pescados', price: 3.99, unit: 'kg' },
  { id: 'p022', name: 'Carne picada mixta', brand: 'Mercadona', category: 'carnes-pescados', price: 5.49, unit: 'kg' },
  { id: 'p023', name: 'Lomo de cerdo', brand: 'Mercadona', category: 'carnes-pescados', price: 6.49, unit: 'kg' },
  { id: 'p024', name: 'Filete de ternera', brand: 'Mercadona', category: 'carnes-pescados', price: 12.99, unit: 'kg' },
  { id: 'p025', name: 'Salmón fresco', brand: 'Mercadona', category: 'carnes-pescados', price: 14.99, unit: 'kg' },
  { id: 'p026', name: 'Merluza en rodajas', brand: 'Mercadona', category: 'carnes-pescados', price: 9.99, unit: 'kg' },
  { id: 'p027', name: 'Gambas peladas', brand: 'Hacendado', category: 'carnes-pescados', price: 8.99, unit: 'pack' },
  { id: 'p029', name: 'Bacalao desalado', brand: 'Mercadona', category: 'carnes-pescados', price: 7.99, unit: 'pack' },

  // Lácteos y huevos
  { id: 'p030', name: 'Huevos camperos L', brand: 'Hacendado', category: 'lacteos-huevos', price: 2.49, unit: 'ud' },
  { id: 'p031', name: 'Leche entera', brand: 'Hacendado', category: 'lacteos-huevos', price: 0.89, unit: 'l' },
  { id: 'p032', name: 'Queso manchego curado', brand: 'Hacendado', category: 'lacteos-huevos', price: 5.99, unit: 'pack' },
  { id: 'p033', name: 'Queso fresco', brand: 'Hacendado', category: 'lacteos-huevos', price: 1.59, unit: 'ud' },
  { id: 'p034', name: 'Yogur natural sin azúcar', brand: 'Hacendado', category: 'lacteos-huevos', price: 0.49, unit: 'ud' },
  { id: 'p035', name: 'Mantequilla', brand: 'Hacendado', category: 'lacteos-huevos', price: 1.99, unit: 'pack' },
  { id: 'p036', name: 'Nata para cocinar', brand: 'Hacendado', category: 'lacteos-huevos', price: 0.99, unit: 'ud' },
  { id: 'p037', name: 'Mozzarella fresca', brand: 'Hacendado', category: 'lacteos-huevos', price: 1.39, unit: 'ud' },

  // Pasta, arroz y legumbres
  { id: 'p040', name: 'Espaguetis n.5', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.59, unit: 'pack' },
  { id: 'p041', name: 'Macarrones', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.59, unit: 'pack' },
  { id: 'p042', name: 'Arroz redondo', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.99, unit: 'kg' },
  { id: 'p043', name: 'Lentejas', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 1.29, unit: 'kg' },
  { id: 'p044', name: 'Garbanzos cocidos', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.79, unit: 'ud' },
  { id: 'p045', name: 'Alubias blancas', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 0.89, unit: 'ud' },
  { id: 'p046', name: 'Cuscús', brand: 'Hacendado', category: 'pasta-arroz-legumbres', price: 1.49, unit: 'pack' },

  // Conservas
  { id: 'p028', name: 'Atún claro al natural', brand: 'Hacendado', category: 'conservas', price: 0.89, unit: 'ud' },
  { id: 'p050', name: 'Tomate triturado', brand: 'Hacendado', category: 'conservas', price: 0.69, unit: 'ud' },
  { id: 'p051', name: 'Tomate frito', brand: 'Hacendado', category: 'conservas', price: 0.89, unit: 'ud' },
  { id: 'p052', name: 'Caldo de pollo', brand: 'Hacendado', category: 'conservas', price: 1.29, unit: 'ud' },
  { id: 'p053', name: 'Caldo de verduras', brand: 'Hacendado', category: 'conservas', price: 1.29, unit: 'ud' },
  { id: 'p054', name: 'Aceitunas negras sin hueso', brand: 'Hacendado', category: 'conservas', price: 1.19, unit: 'ud' },

  // Pan y bollería
  { id: 'p060', name: 'Pan de molde integral', brand: 'Hacendado', category: 'pan-bolleria', price: 1.19, unit: 'ud' },
  { id: 'p061', name: 'Baguette', brand: 'Mercadona', category: 'pan-bolleria', price: 0.49, unit: 'ud' },
  { id: 'p062', name: 'Pan de pueblo', brand: 'Mercadona', category: 'pan-bolleria', price: 1.99, unit: 'ud' },
  { id: 'p063', name: 'Tostadas integrales', brand: 'Hacendado', category: 'pan-bolleria', price: 1.29, unit: 'pack' },

  // Aceites y salsas
  { id: 'p070', name: 'Aceite de oliva virgen extra', brand: 'Hacendado', category: 'aceites-salsas', price: 4.99, unit: 'l' },
  { id: 'p071', name: 'Aceite de girasol', brand: 'Hacendado', category: 'aceites-salsas', price: 1.99, unit: 'l' },
  { id: 'p072', name: 'Salsa de soja', brand: 'Hacendado', category: 'aceites-salsas', price: 1.49, unit: 'ud' },
  { id: 'p073', name: 'Vinagre de manzana', brand: 'Hacendado', category: 'aceites-salsas', price: 0.99, unit: 'ud' },

  // Congelados
  { id: 'p080', name: 'Guisantes congelados', brand: 'Hacendado', category: 'congelados', price: 1.29, unit: 'pack' },
  { id: 'p081', name: 'Espinacas congeladas', brand: 'Hacendado', category: 'congelados', price: 1.49, unit: 'pack' },
  { id: 'p082', name: 'Verduras para wok', brand: 'Hacendado', category: 'congelados', price: 1.99, unit: 'pack' },
]

export const productMap = new Map(products.map(p => [p.id, p]))

export const CATEGORY_LABELS: Record<string, string> = {
  'frutas-verduras': 'Frutas y verduras',
  'carnes-pescados': 'Carnes y pescados',
  'lacteos-huevos': 'Lácteos y huevos',
  'pasta-arroz-legumbres': 'Pasta, arroz y legumbres',
  'conservas': 'Conservas',
  'pan-bolleria': 'Pan y bollería',
  'bebidas': 'Bebidas',
  'aceites-salsas': 'Aceites y salsas',
  'congelados': 'Congelados',
}
