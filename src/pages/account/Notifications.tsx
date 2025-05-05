import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowLeft, Check, Bell, Package, CreditCard, Star, Filter, Search, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { useNotifications, NotificationType } from "@/hooks/use-notifications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

// Function to generate relative time string
const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) {
    return `${diffInSeconds} seconds ago`;
  }
  
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? 'minute' : 'minutes'} ago`;
  }
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? 'hour' : 'hours'} ago`;
  }
  
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 30) {
    return `${diffInDays} ${diffInDays === 1 ? 'day' : 'days'} ago`;
  }
  
  const diffInMonths = Math.floor(diffInDays / 30);
  return `${diffInMonths} ${diffInMonths === 1 ? 'month' : 'months'} ago`;
};

const Notifications = () => {
  const navigate = useNavigate();
  const { 
    notifications, 
    markAsRead, 
    markAsUnread, 
    markAllAsRead, 
    unreadCount 
  } = useNotifications();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Check if user is logged in
  useEffect(() => {
    const loginStatus = localStorage.getItem("isLoggedIn") === "true";
    if (!loginStatus) {
      toast.error("Please login to access your notifications");
      navigate("/login");
      return;
    }
    
    setIsLoggedIn(loginStatus);
  }, [navigate]);

  // Filter notifications based on active tab and search query
  const filteredNotifications = notifications.filter(notification => {
    // Filter by tab
    if (activeTab === "unread" && notification.read) return false;
    if (activeTab === "order" && notification.type !== NotificationType.ORDER_STATUS) return false;
    if (activeTab === "transaction" && notification.type !== NotificationType.PAYMENT) return false;
    if (activeTab === "completion" && notification.type !== NotificationType.ADMIN_ORDER) return false;
    
    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        notification.title.toLowerCase().includes(query) ||
        notification.description.toLowerCase().includes(query)
      );
    }
    
    return true;
  });

  // Group notifications by date
  const groupNotificationsByDate = (notifications: typeof filteredNotifications) => {
    const groups: { [key: string]: typeof filteredNotifications } = {};
    
    notifications.forEach(notification => {
      const date = notification.timestamp;
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      let groupKey = '';
      
      if (date.toDateString() === today.toDateString()) {
        groupKey = 'Today';
      } else if (date.toDateString() === yesterday.toDateString()) {
        groupKey = 'Yesterday';
      } else {
        groupKey = date.toLocaleDateString('en-US', { 
          month: 'long', 
          day: 'numeric',
          year: 'numeric'
        });
      }
      
      if (!groups[groupKey]) {
        groups[groupKey] = [];
      }
      
      groups[groupKey].push(notification);
    });
    
    return groups;
  };

  // Toggle read/unread status of a notification
  const toggleReadStatus = (id: string, currentReadStatus: boolean) => {
    if (currentReadStatus) {
      markAsUnread(id);
      toast.success("Notification marked as unread");
    } else {
      markAsRead(id);
      toast.success("Notification marked as read");
    }
  };

  // Handle notification click
  const handleNotificationClick = (notification: typeof notifications[0]) => {
    // Mark as read when clicked
    if (!notification.read) {
      markAsRead(notification.id);
    }
    
    // Navigate to the link if provided
    if (notification.link) {
      navigate(notification.link);
    }
  };

  // Get icon based on notification type
  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.ORDER_STATUS:
        return <Package className="h-5 w-5 text-blue-500" />;
      case NotificationType.PAYMENT:
        return <CreditCard className="h-5 w-5 text-green-500" />;
      case NotificationType.ADMIN_ORDER:
        return <Star className="h-5 w-5 text-amber-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  // Get color class based on notification type
  const getNotificationColorClass = (type: NotificationType) => {
    switch (type) {
      case NotificationType.ORDER_STATUS:
        return "border-l-blue-500";
      case NotificationType.PAYMENT:
        return "border-l-green-500";
      case NotificationType.ADMIN_ORDER:
        return "border-l-amber-500";
      default:
        return "border-l-gray-300";
    }
  };

  if (!isLoggedIn) {
    return <div>Redirecting to login...</div>;
  }

  const groupedNotifications = groupNotificationsByDate(filteredNotifications);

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
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center">
              <CardTitle>All Notifications</CardTitle>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {unreadCount} unread
                </Badge>
              )}
            </div>
            
            <div className="flex space-x-2">
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={markAllAsRead}>
                  <Check className="mr-2 h-4 w-4" />
                  Mark all as read
                </Button>
              )}
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Filter className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setActiveTab("all")}>
                    All Notifications
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setActiveTab("unread")}>
                    Unread
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setActiveTab("order")}>
                    Order Updates
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setActiveTab("transaction")}>
                    Transactions
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setActiveTab("completion")}>
                    Completions
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          
          <CardContent>
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                <Input 
                  placeholder="Search notifications..." 
                  className="pl-8"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
              <TabsList className="mb-2 w-full grid grid-cols-5">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="unread">Unread</TabsTrigger>
                <TabsTrigger value="order">Orders</TabsTrigger>
                <TabsTrigger value="transaction">Transactions</TabsTrigger>
                <TabsTrigger value="completion">Completions</TabsTrigger>
              </TabsList>
            </Tabs>
            
            <div className="space-y-6">
              {Object.keys(groupedNotifications).length > 0 ? (
                Object.entries(groupedNotifications).map(([date, notifications]) => (
                  <div key={date} className="space-y-3">
                    <h3 className="text-sm font-medium text-gray-500">{date}</h3>
                    <div className="space-y-2">
                      {notifications.map((notification) => (
                        <div 
                          key={notification.id} 
                          className={`relative flex items-start p-4 border-l-4 ${getNotificationColorClass(notification.type)} ${notification.read ? 'bg-white' : 'bg-blue-50'} rounded-md hover:bg-gray-50`}
                        >
                          <div className="mr-4 mt-0.5">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div 
                            className="flex-1 min-w-0 cursor-pointer" 
                            onClick={() => handleNotificationClick(notification)}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <h4 className={`text-base font-medium ${notification.read ? 'text-gray-700' : 'text-black'}`}>
                                {notification.title}
                                {notification.orderId && (
                                  <span className="text-gray-500 text-xs ml-2">
                                    (Order #{notification.orderId})
                                  </span>
                                )}
                              </h4>
                              <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                                {getRelativeTime(notification.timestamp)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 line-clamp-2">
                              {notification.description}
                            </p>
                            {notification.link && (
                              <div className="mt-2">
                                <Link 
                                  to={notification.link} 
                                  className="text-xs text-blue-600 hover:underline inline-flex items-center"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  View details
                                  <ExternalLink className="h-3 w-3 ml-1" />
                                </Link>
                              </div>
                            )}
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="ml-2 h-8 px-2"
                            onClick={() => toggleReadStatus(notification.id, notification.read)}
                            title={notification.read ? "Mark as unread" : "Mark as read"}
                          >
                            <Check className={`h-4 w-4 ${notification.read ? 'text-green-500' : 'text-gray-400'}`} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                    <Bell className="h-6 w-6 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium mb-1">No notifications found</h3>
                  {searchQuery ? (
                    <p className="text-gray-500">No results found for "{searchQuery}"</p>
                  ) : (
                    <p className="text-gray-500">You're all caught up!</p>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </>
  );
};

export default Notifications; 