const productImageWidths = [200, 400, 600, 800, 1000, 1200, 1400, 1600, 1800];

export function getProductImageSources(image: string) {
  const isShopifyImage = image.startsWith('https://cdn.shopify.com/s/files/');
  const isUnsplashImage = image.startsWith('https://images.unsplash.com/');

  if (!isShopifyImage && !isUnsplashImage) return { src: image };

  const url = new URL(image);
  const createSource = (width: number) => {
    const source = new URL(url);
    if (isShopifyImage) {
      source.searchParams.set('width', String(width));
      source.searchParams.delete('height');
      source.searchParams.delete('crop');
    } else {
      source.searchParams.set('w', String(width));
      source.searchParams.delete('h');
      source.searchParams.set('fit', 'max');
    }
    return source.toString();
  };

  return {
    src: createSource(800),
    srcSet: productImageWidths.map((width) => `${createSource(width)} ${width}w`).join(', '),
  };
}
