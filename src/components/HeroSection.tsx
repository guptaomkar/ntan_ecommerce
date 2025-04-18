
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const HeroSection = () => {
  return (
    <section className="relative py-20 px-4 md:py-32 bg-gradient-to-r from-joy-light to-white overflow-hidden">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="text-center md:text-left">
            <div className="space-y-6 max-w-xl mx-auto md:mx-0">
              <h1 className="font-bold text-4xl md:text-5xl lg:text-6xl leading-tight">
                Discover Your <span className="text-joy-red">Style</span> With Joy
              </h1>
              <p className="text-gray-600 text-lg md:text-xl">
                Explore our latest collection of trendy products that bring joy to your everyday life.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start">
                <Button className="btn-joy">Shop Now</Button>
                <Button 
                  variant="outline" 
                  className="border-joy-red text-joy-red hover:bg-joy-red hover:text-white"
                >
                  View Categories
                </Button>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <div className="aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl transform md:translate-x-8 animate-pulse-scale">
              <img 
                src="https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=992&q=80"
                alt="Fashion model with shopping bags" 
                className="w-full h-full object-cover object-center"
              />
            </div>
            
            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-lg hidden md:block">
              <div className="flex items-center space-x-2">
                <div className="bg-green-100 rounded-full p-2">
                  <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="font-medium">Free shipping on orders $50+</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Decorative elements */}
      <div className="hidden md:block absolute -bottom-24 -left-24 w-80 h-80 bg-joy-pink/10 rounded-full filter blur-3xl opacity-70"></div>
      <div className="hidden md:block absolute top-10 right-10 w-20 h-20 bg-joy-orange/20 rounded-full filter blur-xl"></div>
    </section>
  );
};

export default HeroSection;
