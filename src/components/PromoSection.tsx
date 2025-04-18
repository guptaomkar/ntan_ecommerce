
import { Truck, RotateCcw, Clock, CreditCard } from "lucide-react";

const PromoSection = () => {
  const benefits = [
    {
      icon: <Truck className="h-8 w-8 text-joy-red" />,
      title: "Free Shipping",
      description: "On all orders over $50"
    },
    {
      icon: <RotateCcw className="h-8 w-8 text-joy-red" />,
      title: "Easy Returns",
      description: "30-day return policy"
    },
    {
      icon: <Clock className="h-8 w-8 text-joy-red" />,
      title: "Fast Delivery",
      description: "Get your order in 2-5 days"
    },
    {
      icon: <CreditCard className="h-8 w-8 text-joy-red" />,
      title: "Secure Payment",
      description: "Multiple payment methods"
    }
  ];
  
  return (
    <section className="py-10 px-4">
      <div className="container mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((benefit, index) => (
            <div key={index} className="bg-white rounded-xl p-6 shadow-sm flex flex-col items-center text-center transition-transform hover:transform hover:-translate-y-1">
              <div className="bg-joy-red/10 p-4 rounded-full mb-4">
                {benefit.icon}
              </div>
              <h3 className="font-semibold text-lg mb-2">{benefit.title}</h3>
              <p className="text-gray-600">{benefit.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PromoSection;
