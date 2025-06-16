// Quick test to verify search consistency between Navbar and SearchResults
// This script simulates the search logic used in both components

const testProducts = [
  { name: "Iphone 16", brand: "Apple", category: "Electronics" },
  { name: "vivo T4x 5G", brand: "Vivo", category: "Electronics" },
  { name: "Samsung Galaxy", brand: "Samsung", category: "Electronics" },
  { name: "OnePlus Nord", brand: "OnePlus", category: "Electronics" }
];

function searchProducts(searchQuery, products) {
  const query = searchQuery.toLowerCase().trim();
  
  if (!query) return products;
  
  const queryWords = query.split(/\s+/).filter(word => word.length > 0);
  
  console.log("🔍 Search query words:", queryWords);
  
  const scoredResults = products.map(product => {
    let score = 0;
    const productName = (product.name || '').toLowerCase();
    const productCategory = (product.category || '').toLowerCase();
    const productBrand = (product.brand || '').toLowerCase();
    
    const productNameWords = productName.split(/\s+/).filter(word => word.length > 0);
    
    // 1. Exact phrase match in name
    if (productName.includes(query)) {
      score += 100;
      console.log(`🎯 Exact phrase match for "${product.name}": +100`);
    }
    
    // 2. All query words found in product name
    const nameWordsMatched = queryWords.filter(queryWord => 
      productNameWords.some(nameWord => nameWord.includes(queryWord))
    );
    if (nameWordsMatched.length === queryWords.length) {
      score += 80;
      console.log(`🎯 All words match for "${product.name}": +80`);
    } else if (nameWordsMatched.length > 0) {
      score += nameWordsMatched.length * 20;
      console.log(`🎯 Partial words match for "${product.name}": +${nameWordsMatched.length * 20}`);
    }
    
    // 3. Individual word matching
    queryWords.forEach(queryWord => {
      if (productNameWords.some(nameWord => nameWord.startsWith(queryWord))) {
        score += 30;
        console.log(`🎯 Word starts with "${queryWord}" in "${product.name}": +30`);
      }
      else if (productNameWords.some(nameWord => nameWord.includes(queryWord))) {
        score += 20;
        console.log(`🎯 Word contains "${queryWord}" in "${product.name}": +20`);
      }
      else if (productName.includes(queryWord)) {
        score += 15;
        console.log(`🎯 Name contains "${queryWord}" in "${product.name}": +15`);
      }
    });
    
    // 4. Brand matching
    if (productBrand && queryWords.some(word => productBrand.includes(word))) {
      score += 25;
      console.log(`🎯 Brand match for "${product.name}": +25`);
    }
    
    return { ...product, searchScore: score };
  });
  
  const filteredResults = scoredResults
    .filter(product => product.searchScore > 0)
    .sort((a, b) => b.searchScore - a.searchScore);
  
  console.log("🏆 Final results:", filteredResults.map(p => ({ 
    name: p.name, 
    score: p.searchScore 
  })));
  
  return filteredResults;
}

// Test cases
console.log("=== Testing case-insensitive search ===");

console.log("\n1. Testing 'iphone' (lowercase):");
searchProducts("iphone", testProducts);

console.log("\n2. Testing 'IPHONE' (uppercase):");
searchProducts("IPHONE", testProducts);

console.log("\n3. Testing 'vivo' (lowercase):");
searchProducts("vivo", testProducts);

console.log("\n4. Testing 'VIVO' (uppercase):");
searchProducts("VIVO", testProducts);

console.log("\n5. Testing 'galaxy' (partial match):");
searchProducts("galaxy", testProducts);
