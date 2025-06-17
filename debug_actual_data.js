// Test with actual product data from your database
const actualProducts = [
  { _id: "684b0b0493e384300d0066df", name: "AI Connect", category: "Uncategorized" },
  { _id: "683dca592ccb7c496e09d4c3", name: "vivo T4x 5G", category: "Phones" },
  { _id: "681dd1e8418619fe495218de", name: "Iphone 16", category: "Phones" },
  { _id: "681a3979bd58131c636bbbe4", name: "Pigeon Special Plus 3 L Inner Lid Pressure Cooker", category: "Utensils" },
  { _id: "6819c6d46784b64ff18c20d5", name: "Iphone Fifteen", category: "Phones" },
  { _id: "684d9d7f41a5a01abc607862", name: "Vintag Black Dial Transparent Resin Strap Digital Watch", category: "Uncategorized" },
  { _id: "684dafcc7d1f5d9d49163d77", name: "asdf", category: "Uncategorized" }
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
    
    // 4. Category matching
    if (productCategory && queryWords.some(word => productCategory.includes(word))) {
      score += 15;
    }
    
    return { ...product, searchScore: score };
  });
  
  const filteredResults = scoredResults
    .filter(product => product.searchScore > 0)
    .sort((a, b) => b.searchScore - a.searchScore);
  
  console.log("🏆 Filtered results:", filteredResults.map(p => ({ 
    id: p._id,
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

// Test cases with your actual data
console.log("=== Testing search results with your actual product data ===\n");

console.log("1. Testing 'iPhone' (should show both iPhone products):");
searchProducts("iPhone", actualProducts);

console.log("\n2. Testing 'phone' (should show all phone products):");
searchProducts("phone", actualProducts);

console.log("\n3. Testing 'vivo' (should show vivo product):");
searchProducts("vivo", actualProducts);

console.log("\n4. Testing 'Phones' (should show products in Phones category):");
searchProducts("Phones", actualProducts);
