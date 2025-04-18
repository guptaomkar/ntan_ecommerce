
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useCategories } from "@/contexts/CategoryContext";

const CategorySection = () => {
  const sliderRef = useRef<HTMLDivElement>(null);
  const { categories } = useCategories();
  
  const scroll = (direction: 'left' | 'right') => {
    if (!sliderRef.current) return;
    
    const { scrollLeft, clientWidth } = sliderRef.current;
    const scrollTo = direction === 'left' 
      ? scrollLeft - clientWidth / 2
      : scrollLeft + clientWidth / 2;
      
    sliderRef.current.scrollTo({
      left: scrollTo,
      behavior: 'smooth'
    });
  };

  if (categories.length === 0) {
    return null;
  }
  
  return (
    <section className="py-16 px-4">
      <div className="container mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold mb-4">Shop by Category</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Browse our wide selection of products from various categories to find exactly what you're looking for.
          </p>
        </div>
        
        <div className="relative">
          {/* Slider controls */}
          <button 
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-joy-red hover:text-white p-2 rounded-full shadow-md transition-colors duration-200 hidden md:block"
            aria-label="Scroll left"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          
          <button 
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-joy-red hover:text-white p-2 rounded-full shadow-md transition-colors duration-200 hidden md:block"
            aria-label="Scroll right"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
          
          {/* Category slider */}
          <div 
            ref={sliderRef}
            className="flex space-x-6 overflow-x-auto scrollbar-none pb-4 snap-x snap-mandatory"
          >
            {categories.map((category) => (
              <Link 
                key={category.id}
                to={category.path}
                className="flex-shrink-0 w-64 md:w-72 snap-start group"
              >
                <div className="card-joy h-full overflow-hidden">
                  <div className="relative h-64 overflow-hidden">
                    <img 
                      src={category.image} 
                      alt={category.name} 
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors duration-300"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <h3 className="text-white text-xl font-bold px-4 py-2 bg-joy-red/80 rounded-md">
                        {category.name}
                      </h3>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategorySection;
