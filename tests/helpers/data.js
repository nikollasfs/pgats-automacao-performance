import exec from 'k6/execution';

export function createUniqueUser() {
  const uniqueId = `${exec.vu.idInTest}-${exec.scenario.iterationInInstance}-${Date.now()}`;
  return {
    name: `Cliente Performance ${uniqueId}`,
    email: `cliente.performance.${uniqueId}@example.test`,
    password: 'Senha@123',
  };
}

export function createUniqueProduct(product) {
  const uniqueId = `${exec.vu.idInTest}-${exec.scenario.iterationInInstance}-${Date.now()}`;
  return {
    name: `${product.name} ${uniqueId}`,
    description: product.description,
    categoryId: product.categoryId,
    price: product.price,
    stock: product.stock,
  };
}

export function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}
