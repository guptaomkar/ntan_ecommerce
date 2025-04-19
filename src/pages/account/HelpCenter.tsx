import { useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { ArrowLeft, HelpCircle, Phone, Mail, MessageSquare } from "lucide-react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const HelpCenter = () => {
  const navigate = useNavigate();

  const faqs = [
    {
      question: "How do I track my order?",
      answer: "You can track your order by going to 'My Orders' in your account dashboard or by using the Track Order page. You'll need your order number which was sent to you in the order confirmation email."
    },
    {
      question: "What is your return policy?",
      answer: "We accept returns within 30 days of delivery. Items must be in their original condition with tags attached. To initiate a return, go to 'My Orders' section in your account."
    },
    {
      question: "How long does shipping take?",
      answer: "Standard shipping typically takes 3-5 business days. Express shipping is available for 1-2 business days delivery. Please note that delivery times may vary based on your location."
    },
    {
      question: "Do you ship internationally?",
      answer: "Yes, we ship to most countries worldwide. International shipping typically takes 7-14 business days. Import duties and taxes may apply, which are the responsibility of the customer."
    },
    {
      question: "How can I cancel my order?",
      answer: "If your order hasn't shipped yet, you can cancel it from the 'My Orders' section. If it has already shipped, you'll need to wait for it to arrive and then initiate a return."
    }
  ];

  return (
    <>
      <Navbar />
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Button 
          variant="ghost" 
          className="mb-6" 
          onClick={() => navigate("/account")}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Account
        </Button>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="md:col-span-3">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <HelpCircle className="mr-2 h-5 w-5" />
                  Help Center
                </CardTitle>
                <CardDescription>
                  Find answers to frequently asked questions or contact our support team
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
          
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Contact Us</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start">
                  <Phone className="h-5 w-5 mr-3 text-gray-500 mt-0.5" />
                  <div>
                    <h3 className="font-medium">Phone Support</h3>
                    <p className="text-sm text-gray-500">+1 (800) 123-4567</p>
                    <p className="text-xs text-gray-500">Mon-Fri, 9am-6pm EST</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <Mail className="h-5 w-5 mr-3 text-gray-500 mt-0.5" />
                  <div>
                    <h3 className="font-medium">Email Support</h3>
                    <p className="text-sm text-gray-500">support@joyred.com</p>
                    <p className="text-xs text-gray-500">24/7, response within 24 hours</p>
                  </div>
                </div>
                
                <div className="flex items-start">
                  <MessageSquare className="h-5 w-5 mr-3 text-gray-500 mt-0.5" />
                  <div>
                    <h3 className="font-medium">Live Chat</h3>
                    <p className="text-sm text-gray-500">Chat with our team</p>
                    <p className="text-xs text-gray-500">Available 24/7</p>
                  </div>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full bg-joy-red hover:bg-joy-red/90">
                  Start Live Chat
                </Button>
              </CardFooter>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-joy-red">
                  Shipping Information
                </Button>
                <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-joy-red">
                  Return & Refund Policy
                </Button>
                <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-joy-red">
                  Size Guides
                </Button>
                <Button variant="ghost" className="w-full justify-start text-gray-700 hover:text-joy-red">
                  Product Care
                </Button>
              </CardContent>
            </Card>
          </div>
          
          <div className="md:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Frequently Asked Questions</CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {faqs.map((faq, index) => (
                    <AccordionItem key={index} value={`item-${index}`}>
                      <AccordionTrigger>{faq.question}</AccordionTrigger>
                      <AccordionContent>{faq.answer}</AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default HelpCenter; 