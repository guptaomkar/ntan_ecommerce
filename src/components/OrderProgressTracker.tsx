import { ShoppingCart, CheckCircle2, Package, Truck, HomeIcon } from "lucide-react";
import { OrderStatus } from "@/hooks/use-notifications";

interface OrderProgressTrackerProps {
  currentStatus: OrderStatus;
  statusHistory: {
    status: OrderStatus;
    timestamp: string;
  }[];
  showLabels?: boolean;
  showTimestamps?: boolean;
  compact?: boolean;
}

// Order of statuses in the progress tracker
const orderStatusSequence = [
  OrderStatus.PLACED,
  OrderStatus.CONFIRMED,
  OrderStatus.SHIPPED,
  OrderStatus.OUT_FOR_DELIVERY, 
  OrderStatus.DELIVERED
];

const OrderProgressTracker = ({
  currentStatus,
  statusHistory,
  showLabels = true,
  showTimestamps = true,
  compact = false
}: OrderProgressTrackerProps) => {
  // Function to check if a status has been reached/completed
  const isStatusComplete = (status: OrderStatus): boolean => {
    if (status === OrderStatus.CANCELLED) return false;
    
    const currentIndex = orderStatusSequence.indexOf(currentStatus);
    const statusIndex = orderStatusSequence.indexOf(status);
    
    return statusIndex <= currentIndex;
  };

  // Get timestamp for a specific status
  const getStatusTimestamp = (status: OrderStatus): string | null => {
    const statusEntry = statusHistory.find(entry => entry.status === status);
    return statusEntry ? statusEntry.timestamp : null;
  };

  // Format timestamp for display
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    
    if (compact) {
      // Simple format for compact view
      return date.toLocaleDateString();
    }
    
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: true
    });
  };

  // Get icon for specific status
  const getStatusIcon = (status: OrderStatus) => {
    const isCompleted = isStatusComplete(status);
    const className = `h-${compact ? '4' : '6'} w-${compact ? '4' : '6'} ${
      isCompleted ? 'text-joy-red' : 'text-gray-300'
    }`;
    
    switch (status) {
      case OrderStatus.PLACED:
        return <ShoppingCart className={className} />;
      case OrderStatus.CONFIRMED:
        return <CheckCircle2 className={className} />;
      case OrderStatus.SHIPPED:
        return <Package className={className} />;
      case OrderStatus.OUT_FOR_DELIVERY:
        return <Truck className={className} />;
      case OrderStatus.DELIVERED:
        return <HomeIcon className={className} />;
      default:
        return <CheckCircle2 className={className} />;
    }
  };

  // Format status for display
  const formatStatus = (status: OrderStatus): string => {
    return status.replace(/_/g, ' ').split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
    ).join(' ');
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between">
        {orderStatusSequence.map((status, index) => (
          <div key={status} className="flex flex-col items-center relative">
            {/* Status Icon */}
            <div className={`
              rounded-full p-2
              ${isStatusComplete(status) ? 'bg-joy-red/10' : 'bg-gray-100'}
              ${compact ? 'h-8 w-8' : 'h-12 w-12'}
              flex items-center justify-center
            `}>
              {getStatusIcon(status)}
            </div>
            
            {/* Status Label */}
            {showLabels && (
              <div className={`
                mt-2 text-center
                ${compact ? 'text-xs' : 'text-sm font-medium'}
                ${isStatusComplete(status) ? 'text-gray-900' : 'text-gray-500'}
              `}>
                {formatStatus(status)}
              </div>
            )}
            
            {/* Status Timestamp */}
            {showTimestamps && (
              <div className={`
                ${compact ? 'text-xs' : 'text-xs'} text-gray-500 mt-1 text-center
                ${!getStatusTimestamp(status) ? 'opacity-0' : ''}
              `}>
                {getStatusTimestamp(status) 
                  ? formatTimestamp(getStatusTimestamp(status)!) 
                  : '-'}
              </div>
            )}
            
            {/* Connector line between status icons */}
            {index < orderStatusSequence.length - 1 && (
              <div className="absolute h-px bg-gray-200 top-1/2 transform -translate-y-1/2 left-full w-full z-0">
                <div 
                  className="h-full bg-joy-red"
                  style={{ 
                    width: `${
                      isStatusComplete(status) && isStatusComplete(orderStatusSequence[index + 1])
                        ? '100%'
                        : isStatusComplete(status) && currentStatus === status
                          ? '50%'
                          : '0%'
                    }` 
                  }}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrderProgressTracker; 