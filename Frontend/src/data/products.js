// Fetch from backend and map DB schema to what the frontend expects
export const fetchProducts = async () => {
  try {
    const res = await fetch("http://localhost:5000/api/products");
    const dbProducts = await res.json();
    return dbProducts.map(p => ({
      id: p._id,
      name: p.ProductName || p.productName || p.name || 'Unnamed Product',
      price: p.Price || p.price || 0,
      image: p.image || 'https://via.placeholder.com/300',
      category: p.Category?.toLowerCase() || p.category?.toLowerCase() || 'essentials',
      description: p.Description || p.description || 'No description available.',
      colors: ['#000000', '#FFFFFF'],
      colorNames: ['Black', 'White'],
      sizes: ['S', 'M', 'L'],
      material: ['100% Cotton'],
      rating: 4.5,
      reviews: Math.floor(Math.random() * 100),
      isBestSeller: true,
      isSustainable: true
    }));
  } catch (err) {
    console.error("Failed to fetch products:", err);
    return [];
  }
};

export const getProductById = async (id) => {
  const products = await fetchProducts();
  return products.find((p) => p.id === id);
};

export const getProductsByCategory = async (category) => {
  const products = await fetchProducts();
  return products.filter((p) => p.category === category);
};

export const getBestSellers = async () => {
  const products = await fetchProducts();
  return products.filter((p) => p.isBestSeller).slice(0, 4);
};