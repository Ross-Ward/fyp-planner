"use client"

import * as React from "react"
import { MapPin, Navigation, Clock, CheckCircle, AlertCircle, Loader2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

interface LocationData {
  latitude: number
  longitude: number
  accuracy: number
  timestamp: Date
  address?: string
}

interface LocationFeaturesProps {
  onLocationUpdate?: (location: LocationData) => void
  className?: string
}

export function LocationFeatures({ onLocationUpdate, className }: LocationFeaturesProps) {
  const [location, setLocation] = React.useState<LocationData | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [watchId, setWatchId] = React.useState<number | null>(null)

  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        })
      })

      const locationData: LocationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: new Date()
      }

      // Try to get address from coordinates
      try {
        const address = await reverseGeocode(locationData.latitude, locationData.longitude)
        locationData.address = address
      } catch (err) {
        console.warn('Failed to get address:', err)
      }

      setLocation(locationData)
      onLocationUpdate?.(locationData)
    } catch (err: any) {
      let errorMessage = 'Failed to get location'
      
      switch (err.code) {
        case err.PERMISSION_DENIED:
          errorMessage = 'Location access denied by user'
          break
        case err.POSITION_UNAVAILABLE:
          errorMessage = 'Location information is unavailable'
          break
        case err.TIMEOUT:
          errorMessage = 'Location request timed out'
          break
      }
      
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const startWatchingLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by this browser')
      return
    }

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date()
        }
        
        setLocation(locationData)
        onLocationUpdate?.(locationData)
      },
      (err) => {
        console.error('Location watch error:', err)
      },
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 30000
      }
    )

    setWatchId(id)
  }

  const stopWatchingLocation = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId)
      setWatchId(null)
    }
  }

  React.useEffect(() => {
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId)
      }
    }
  }, [watchId])

  const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
    // Using a free geocoding service (you might want to use a proper API key in production)
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    )
    
    if (!response.ok) {
      throw new Error('Geocoding failed')
    }
    
    const data = await response.json()
    return data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`
  }

  const formatCoordinates = (lat: number, lng: number) => {
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`
  }

  const getAccuracyColor = (accuracy: number) => {
    if (accuracy <= 10) return 'text-green-600'
    if (accuracy <= 50) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getAccuracyText = (accuracy: number) => {
    if (accuracy <= 10) return 'High'
    if (accuracy <= 50) return 'Medium'
    return 'Low'
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-sm flex items-center space-x-2">
          <MapPin className="h-4 w-4" />
          <span>Location Services</span>
        </CardTitle>
        <CardDescription className="text-xs">
          Get your current location for meeting check-ins
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center space-x-2 text-sm text-red-600 bg-red-50 p-2 rounded">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {location && (
          <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Current Location</span>
              <Badge 
                variant="outline" 
                className={getAccuracyColor(location.accuracy)}
              >
                {getAccuracyText(location.accuracy)} accuracy
              </Badge>
            </div>
            
            <div className="space-y-2 text-xs">
              <div>
                <span className="text-muted-foreground">Coordinates:</span>
                <br />
                <span className="font-mono">
                  {formatCoordinates(location.latitude, location.longitude)}
                </span>
              </div>
              
              {location.address && (
                <div>
                  <span className="text-muted-foreground">Address:</span>
                  <br />
                  <span>{location.address}</span>
                </div>
              )}
              
              <div>
                <span className="text-muted-foreground">Accuracy:</span>
                <br />
                <span>±{Math.round(location.accuracy)}m</span>
              </div>
              
              <div>
                <span className="text-muted-foreground">Updated:</span>
                <br />
                <span>{location.timestamp.toLocaleTimeString()}</span>
              </div>
            </div>
          </div>
        )}

        <div className="flex space-x-2">
          <Button
            onClick={getCurrentLocation}
            disabled={isLoading}
            size="sm"
            className="flex-1"
          >
            {isLoading ? (
              <Loader2 className="h-3 w-3 mr-1 animate-spin" />
            ) : (
              <Navigation className="h-3 w-3 mr-1" />
            )}
            Get Location
          </Button>
          
          {watchId === null ? (
            <Button
              onClick={startWatchingLocation}
              variant="outline"
              size="sm"
            >
              Watch
            </Button>
          ) : (
            <Button
              onClick={stopWatchingLocation}
              variant="outline"
              size="sm"
            >
              Stop
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// Meeting Check-in Component
interface MeetingCheckInProps {
  meetingId: string
  meetingLocation?: {
    latitude: number
    longitude: number
    radius: number // in meters
    name: string
  }
  onCheckIn?: (location: LocationData) => void
  className?: string
}

export function MeetingCheckIn({ 
  meetingId, 
  meetingLocation, 
  onCheckIn, 
  className 
}: MeetingCheckInProps) {
  const [isCheckedIn, setIsCheckedIn] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [distance, setDistance] = React.useState<number | null>(null)

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3 // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180
    const φ2 = lat2 * Math.PI / 180
    const Δφ = (lat2 - lat1) * Math.PI / 180
    const Δλ = (lon2 - lon1) * Math.PI / 180

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))

    return R * c // Distance in meters
  }

  const handleCheckIn = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        })
      })

      const currentLocation: LocationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: new Date()
      }

      // Check if within meeting location radius
      if (meetingLocation) {
        const dist = calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          meetingLocation.latitude,
          meetingLocation.longitude
        )
        
        setDistance(dist)

        if (dist > meetingLocation.radius) {
          setError(`You are ${Math.round(dist)}m away from the meeting location. Please get closer to check in.`)
          return
        }
      }

      // Submit check-in
      const response = await fetch(`/api/meetings/${meetingId}/checkin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          location: currentLocation,
          timestamp: currentLocation.timestamp.toISOString()
        })
      })

      if (!response.ok) {
        throw new Error('Failed to check in')
      }

      setIsCheckedIn(true)
      onCheckIn?.(currentLocation)
    } catch (err: any) {
      let errorMessage = 'Failed to check in'
      
      if (err.code === err.PERMISSION_DENIED) {
        errorMessage = 'Location access is required for check-in'
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        errorMessage = 'Unable to determine your location'
      } else if (err.code === err.TIMEOUT) {
        errorMessage = 'Location request timed out'
      }
      
      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  if (isCheckedIn) {
    return (
      <Card className={cn("border-green-200 bg-green-50", className)}>
        <CardContent className="p-4">
          <div className="flex items-center space-x-2 text-green-700">
            <CheckCircle className="h-5 w-5" />
            <div>
              <div className="font-medium">Checked In Successfully</div>
              <div className="text-sm text-green-600">
                You have been marked as present for this meeting
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-sm flex items-center space-x-2">
          <MapPin className="h-4 w-4" />
          <span>Meeting Check-In</span>
        </CardTitle>
        {meetingLocation && (
          <CardDescription className="text-xs">
            Check in at {meetingLocation.name}
          </CardDescription>
        )}
      </CardHeader>
      
      <CardContent className="space-y-4">
        {error && (
          <div className="flex items-center space-x-2 text-sm text-red-600 bg-red-50 p-2 rounded">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {distance !== null && meetingLocation && (
          <div className="text-sm text-muted-foreground">
            Distance to meeting location: {Math.round(distance)}m
            {distance <= meetingLocation.radius && (
              <span className="text-green-600 ml-2">✓ Within range</span>
            )}
          </div>
        )}

        <Button
          onClick={handleCheckIn}
          disabled={isLoading}
          className="w-full"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Checking In...
            </>
          ) : (
            <>
              <Clock className="h-4 w-4 mr-2" />
              Check In to Meeting
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}

// Hook for location-based features
export function useLocation() {
  const [location, setLocation] = React.useState<LocationData | null>(null)
  const [isWatching, setIsWatching] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const getCurrentLocation = React.useCallback(async () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported')
      return null
    }

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        })
      })

      const locationData: LocationData = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
        timestamp: new Date()
      }

      setLocation(locationData)
      setError(null)
      return locationData
    } catch (err: any) {
      setError(err.message)
      return null
    }
  }, [])

  const watchLocation = React.useCallback(() => {
    if (!navigator.geolocation || isWatching) return

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date()
        }
        setLocation(locationData)
        setError(null)
      },
      (err) => setError(err.message),
      {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 30000
      }
    )

    setIsWatching(true)
    
    return () => {
      navigator.geolocation.clearWatch(watchId)
      setIsWatching(false)
    }
  }, [isWatching])

  return {
    location,
    error,
    isWatching,
    getCurrentLocation,
    watchLocation
  }
}