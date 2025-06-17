import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useCategories } from "@/contexts/CategoryContext";

const CategorySlider = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const isMobile = useIsMobile();
  const { categories } = useCategories();
  
  // Auto slide interval is maintained for category slider banner on home page
  useEffect(() => {
    if (categories.length === 0) return;
    
    // Auto slide every 4 seconds
    const interval = setInterval(() => {
      setActiveIndex((current) => (current + 1) % categories.length);
    }, 4000);
    
    return () => clearInterval(interval);
  }, [categories.length]);
  
  if (categories.length === 0) {
    return null;
  }
  
  return (
    <section className="py-6 border-b">
      <div className="container mx-auto">
        {/* Category navigation */}
        <div className="overflow-x-auto overflow-y-hidden scrollbar-hide">
          <div className="flex justify-center items-center min-w-max px-4">
            {categories.map((category) => (
              <Link 
                key={category.id}
                to={category.path}
                className="flex flex-col items-center mx-8 transition-transform hover:scale-105"
              >
                <div className="w-16 h-16 my-2 rounded-full overflow-hidden bg-white shadow-sm">
                  <img 
                    src={category.image} 
                    alt={category.name} 
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-sm font-medium text-gray-700">{category.name}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Main slider */}
        <div className="mt-8 px-4">
          <div className="relative overflow-hidden rounded-lg">
            <div className="flex transition-transform duration-500" style={{ transform: `translateX(-${activeIndex * 100}%)` }}>
              {categories.map((category, index) => (
                <div 
                  key={category.id}
                  className="w-full flex-shrink-0"
                >
                  <Link to={category.path} className="block">
                    <div className="relative aspect-[16/20] xs:aspect-[16/7] sm:aspect-[16/5] md:aspect-[16/5] lg:aspect-[16/5]">
                      <img 
                        src={category.bannerImage} 
                        alt={category.name} 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent flex items-end p-4 sm:p-6">
                        <div>
                          {/* <h3 className="text-white text-xl sm:text-2xl font-bold mb-2">{category.name}</h3> */}
                          <button className="bg-joy-red text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded hover:bg-joy-red/90 transition-colors text-sm sm:text-base">
                            Shop Now
                          </button>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
            
            {/* Slider indicators */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
              {categories.map((_, i) => (
                <button
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full transition-colors ${
                    i === activeIndex % categories.length ? "bg-joy-red" : "bg-gray-300"
                  }`}
                  onClick={() => setActiveIndex(i)}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CategorySlider;
