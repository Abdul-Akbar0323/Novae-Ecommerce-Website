import { api } from '@/lib/api';
import type { Product } from '@/types';

type ProductPage = { items: Product[]; count: number };

export async function fetchAllProducts(params: URLSearchParams) {
  const limit = 100;
  const items: Product[] = [];
  let count = 0;
  let page = 1;

  do {
    const query = new URLSearchParams(params);
    query.set('page', String(page));
    query.set('limit', String(limit));

    const result = await api<ProductPage>(`/products?${query}`);
    items.push(...result.items);
    count = result.count;
    page += 1;

    if (result.items.length === 0 && items.length < count) {
      throw new Error('Unable to load all products. Please try again.');
    }
  } while (items.length < count);

  return { items, count };
}
