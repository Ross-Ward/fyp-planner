'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface IncomingCallNotificationProps {
  isVisible: boolean;
  callerName: string;
  callerAvatar?: string;
  onAnswer: () => void;
  onReject: () => void;
  className?: string;
}

export function IncomingCallNotification({
  isVisible,
  callerName,
  callerAvatar,
  onAnswer,
  onReject,
  className
}: IncomingCallNotificationProps) {
  const [isRinging, setIsRinging] = useState(false);

  // Ringing animation
  useEffect(() => {
    if (isVisible) {
      setIsRinging(true);
      const interval = setInterval(() => {
        setIsRinging(prev => !prev);
      }, 1000);

      return () => clearInterval(interval);
    } else {
      setIsRinging(false);
    }
  }, [isVisible]);

  // Get user initials
  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase();
  };

  if (!isVisible) return null;

  return (
    <div className={cn(
      "fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4",
      className
    )}>
      <Card className={cn(
        "w-full max-w-md p-6 text-center transition-transform",
        isRinging ? "scale-105" : "scale-100"
      )}>
        {/* Caller Avatar */}
        <div className="mb-4">
          <Avatar className="h-24 w-24 mx-auto">
            <AvatarImage src={callerAvatar} />
            <AvatarFallback className="text-2xl">
              {getUserInitials(callerName)}
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Caller Info */}
        <div className="mb-6">
          <h3 className="text-xl font-semibold mb-1">{callerName}</h3>
          <p className="text-muted-foreground">Incoming video call</p>
        </div>

        {/* Ringing Indicator */}
        <div className="mb-6">
          <div className={cn(
            "w-4 h-4 bg-green-500 rounded-full mx-auto transition-opacity",
            isRinging ? "opacity-100" : "opacity-50"
          )} />
          <p className="text-sm text-muted-foreground mt-2">
            {isRinging ? "Ringing..." : ""}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-6">
          {/* Reject Button */}
          <Button
            size="lg"
            variant="destructive"
            onClick={onReject}
            className="rounded-full h-16 w-16"
          >
            <PhoneOff className="h-6 w-6" />
          </Button>

          {/* Answer Button */}
          <Button
            size="lg"
            variant="default"
            onClick={onAnswer}
            className="rounded-full h-16 w-16 bg-green-500 hover:bg-green-600"
          >
            <Phone className="h-6 w-6" />
          </Button>
        </div>

        {/* Additional Options */}
        <div className="mt-4 flex items-center justify-center gap-4">
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
          >
            <Video className="h-4 w-4 mr-2" />
            Video
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
          >
            <VideoOff className="h-4 w-4 mr-2" />
            Audio only
          </Button>
        </div>
      </Card>
    </div>
  );
}

// Compact version for mobile or small screens
export function CompactIncomingCallNotification({
  isVisible,
  callerName,
  callerAvatar,
  onAnswer,
  onReject,
  className
}: IncomingCallNotificationProps) {
  if (!isVisible) return null;

  const getUserInitials = (name: string) => {
    return name.split(' ').map(n => n.charAt(0)).join('').toUpperCase();
  };

  return (
    <div className={cn(
      "fixed top-4 right-4 z-50 animate-in slide-in-from-right",
      className
    )}>
      <Card className="p-4 w-80 shadow-lg">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12">
            <AvatarImage src={callerAvatar} />
            <AvatarFallback>
              {getUserInitials(callerName)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate">{callerName}</p>
            <p className="text-sm text-muted-foreground">Incoming call</p>
          </div>
          
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              onClick={onReject}
              className="rounded-full h-8 w-8 p-0"
            >
              <PhoneOff className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              onClick={onAnswer}
              className="rounded-full h-8 w-8 p-0 bg-green-500 hover:bg-green-600"
            >
              <Phone className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}