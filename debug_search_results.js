// Debug script to test search results for multiple products in same category
const testProducts = [
  { name: "iPhone 14", brand: "Apple", category: "Electronics", id: 1 },
  { name: "iPhone 15", brand: "Apple", category: "Electronics", id: 2 },
  { name: "iPhone 16", brand: "Apple", category: "Electronics", id: 3 },
  { name: "Samsung Galaxy S23", brand: "Samsung", category: "Electronics", id: 4 },
  { name: "Samsung Galaxy S24", brand: "Samsung", category: "Electronics", id: 5 },
  { name: "OnePlus Nord", brand: "OnePlus", category: "Electronics", id: 6 },
  { name: "vivo T4x 5G", brand: "Vivo", category: "Electronics", id: 7 },
  { name: "Men's T-Shirt", brand: "Generic", category: "Clothing", id: 8 },
  { name: "Women's Dress", brand: "Generic", category: "Clothing", id: 9 }
];

function searchProducts(searchQuery, products) {
  const query = searchQuery.toLowerCase().trim();
  
  if (!query) return products;
  
  const queryWords = query.split(/\s+/).filter(word => word.length > 0);
  
  console.log("🔍 Search query words:", queryWords);
  console.log("📦 Total products to search:", products.length);
  
  const scoredResults = products.map(product => {
    let score = 0;
    const productName = (product.name || '').toLowerCase();
    const productCategory = (product.category || '').toLowerCase();
    const productBrand = (product.brand || '').toLowerCase();
    
    const productNameWords = productName.split(/\s+/).filter(word => word.length > 0);
    
    // 1. Exact phrase match in name
    if (productName.includes(query)) {
      score += 100;
    }
    
    // 2. All query words found in product name
    const nameWordsMatched = queryWords.filter(queryWord => 
      productNameWords.some(nameWord => nameWord.includes(queryWord))
    );
    if (nameWordsMatched.length === queryWords.length) {
      score += 80;
    } else if (nameWordsMatched.length > 0) {
      score += nameWordsMatched.length * 20;
    }
    
    // 3. Individual word matching
    queryWords.forEach(queryWord => {
      if (productNameWords.some(nameWord => nameWord.startsWith(queryWord))) {
        score += 30;
      }
      else if (productNameWords.some(nameWord => nameWord.includes(queryWord))) {
        score += 20;
      }
      else if (productName.includes(queryWord)) {
        score += 15;
      }
    });
    
    // 4. Brand matching
    if (productBrand && queryWords.some(word => productBrand.includes(word))) {
      score += 25;
    }
    
    // 5. Category matching
    if (productCategory && queryWords.some(word => productCategory.includes(word))) {
      score += 15;
    }
    
    return { ...product, searchScore: score };
  });
  
  const filteredResults = scoredResults
    .filter(product => product.searchScore > 0)
    .sort((a, b) => b.searchScore - a.searchScore);
  
  console.log("🏆 Filtered results:", filteredResults.map(p => ({ 
    id: p.id,
    name: p.name, 
    category: p.category,
    score: p.searchScore 
  })));
  
  // Check categories in results
  const categoriesInResults = {};
  filteredResults.forEach(product => {
    if (!categoriesInResults[product.category]) {
      categoriesInResults[product.category] = 0;
    }
    categoriesInResults[product.category]++;
  });
  
  console.log("📊 Categories in results:", categoriesInResults);
  
  return filteredResults;
}

// Test cases
console.log("=== Testing search results for multiple products in same category ===\n");

console.log("1. Testing 'iPhone' (should show multiple iPhones):");
searchProducts("iPhone", testProducts);

console.log("\n2. Testing 'Samsung' (should show multiple Samsung products):");
searchProducts("Samsung", testProducts);

console.log("\n3. Testing 'Electronics' (should show all electronics):");
searchProducts("Electronics", testProducts);

console.log("\n4. Testing 'Apple' (should show all Apple products):");
searchProducts("Apple", testProducts);
