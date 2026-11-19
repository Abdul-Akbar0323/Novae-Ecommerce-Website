export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-PK', {
    style: 'currency',
    currency: 'PKR',
    minimumFractionDigits: 0,
  }).format(price);
};

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 9);
};
