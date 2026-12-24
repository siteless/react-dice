export const getOrders = (items: number[]): number[][] => {
  if (items.length === 1) return [items];

  const orders: number[][] = [];
  for (const first of items) {
    const others = items.filter((item) => item !== first);
    for (const order of getOrders(others)) orders.push([first, ...order]);
  }
  return orders;
};
