import { Link } from "react-router-dom";
import { Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import ProductCard, { Product } from "./ProductCard";

interface CategoryProductsProps {
  title: string;
  categoryPath: string;
  products: Product[];
  onAddToCart: (product: Product, quantity?: number) => void | Promise<void>;
}

const CategoryProducts = ({ title, categoryPath, products, onAddToCart }: CategoryProductsProps) => {
  return (
    <section className="py-8 sm:py-10">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold">{title}</h2>
          <Link 
            to={categoryPath} 
            className="text-joy-red hover:text-joy-red/80 font-medium flex items-center text-sm sm:text-base"
          >
            View all <Plus className="ml-1 h-3 w-3 sm:h-4 sm:w-4" />
          </Link>
        </div>
        
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <div key={product.id} className="h-full">
              <ProductCard 
                product={product}
                onAddToCart={(product) => onAddToCart(product, 1)} 
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoryProducts;
