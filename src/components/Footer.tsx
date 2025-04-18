
import { Link } from "react-router-dom";
import { Mail, Phone, MapPin, Instagram, Facebook, Twitter } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-gray-100 pt-12 pb-8">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <h3 className="text-xl font-bold text-joy-red mb-4">JoyRed</h3>
            <p className="text-gray-600 mb-4">
              Your destination for joyful shopping experiences with quality products
              and exceptional service.
            </p>
            <div className="flex space-x-4">
              <a href="#" className="text-gray-600 hover:text-joy-red" aria-label="Facebook">
                <Facebook size={20} />
              </a>
              <a href="#" className="text-gray-600 hover:text-joy-red" aria-label="Twitter">
                <Twitter size={20} />
              </a>
              <a href="#" className="text-gray-600 hover:text-joy-red" aria-label="Instagram">
                <Instagram size={20} />
              </a>
            </div>
          </div>
          
          {/* Quick Links */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Quick Links</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/" className="text-gray-600 hover:text-joy-red">Home</Link>
              </li>
              <li>
                <Link to="/shop" className="text-gray-600 hover:text-joy-red">Shop</Link>
              </li>
              <li>
                <Link to="/about" className="text-gray-600 hover:text-joy-red">About Us</Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-600 hover:text-joy-red">Contact</Link>
              </li>
              <li>
                <Link to="/blog" className="text-gray-600 hover:text-joy-red">Blog</Link>
              </li>
            </ul>
          </div>
          
          {/* Customer Service */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Customer Service</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/faq" className="text-gray-600 hover:text-joy-red">FAQ</Link>
              </li>
              <li>
                <Link to="/shipping" className="text-gray-600 hover:text-joy-red">Shipping & Returns</Link>
              </li>
              <li>
                <Link to="/privacy" className="text-gray-600 hover:text-joy-red">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-600 hover:text-joy-red">Terms & Conditions</Link>
              </li>
              <li>
                <Link to="/support" className="text-gray-600 hover:text-joy-red">Support</Link>
              </li>
            </ul>
          </div>
          
          {/* Contact */}
          <div>
            <h4 className="text-lg font-semibold mb-4">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-start">
                <MapPin className="h-5 w-5 text-joy-red shrink-0 mr-2" />
                <span className="text-gray-600">
                  123 Joy Street, Fashion District, 
                  <br />New York, NY 10001
                </span>
              </li>
              <li className="flex items-center">
                <Phone className="h-5 w-5 text-joy-red shrink-0 mr-2" />
                <span className="text-gray-600">(123) 456-7890</span>
              </li>
              <li className="flex items-center">
                <Mail className="h-5 w-5 text-joy-red shrink-0 mr-2" />
                <span className="text-gray-600">hello@joyred.com</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-gray-200 mt-10 pt-6">
          <p className="text-center text-gray-500 text-sm">
            © {new Date().getFullYear()} JoyRed. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
