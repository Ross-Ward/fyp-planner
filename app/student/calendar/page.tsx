"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar, Clock, Video, MapPin, Plus } from "lucide-react"

export default function StudentCalendar() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Calendar & Meetings</h1>
          <p className="text-muted-foreground">Manage your schedule and meetings</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Request Meeting
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar View */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>April 2024</CardTitle>
            <CardDescription>Your meeting schedule</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 mb-4">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div key={day} className="text-center text-sm font-medium p-2">
                  {day}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 35 }, (_, i) => {
                const day = i - 6 + 1
                const isCurrentMonth = day > 0 && day <= 30
                const hasEvent = [15, 22, 25].includes(day)

                return (
                  <div
                    key={i}
                    className={`
                      aspect-square p-2 text-sm border rounded-lg cursor-pointer
                      ${isCurrentMonth ? "hover:bg-gray-50" : "text-gray-300"}
                      ${hasEvent ? "bg-blue-50 border-blue-200" : ""}
                      ${day === 15 ? "bg-blue-100 border-blue-300" : ""}
                    `}
                  >
                    {isCurrentMonth && (
                      <div>
                        <span className={day === 15 ? "font-bold" : ""}>{day}</span>
                        {hasEvent && <div className="w-2 h-2 bg-blue-500 rounded-full mt-1"></div>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Upcoming Meetings */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Meetings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border rounded-lg p-3">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium">Weekly Supervision</h4>
                <Badge variant="default">Tomorrow</Badge>
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>2:00 PM - 3:00 PM</span>
                </div>
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4" />
                  <span>Online Meeting</span>
                </div>
              </div>
              <Button size="sm" className="w-full mt-3">
                Join Meeting
              </Button>
            </div>

            <div className="border rounded-lg p-3">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium">Progress Review</h4>
                <Badge variant="outline">April 25</Badge>
              </div>
              <div className="space-y-1 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>10:00 AM - 11:00 AM</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  <span>Room 204, CS Building</span>
                </div>
              </div>
              <Button size="sm" variant="outline" className="w-full mt-3 bg-transparent">
                View Details
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Meeting History */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Meetings</CardTitle>
            <CardDescription>Your meeting history and notes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium">Weekly Supervision</h4>
                <Badge variant="secondary">Completed</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-2">March 20, 2024 • 45 minutes</p>
              <p className="text-sm">
                Discussed methodology progress. Agreed on data collection approach. Next steps: finalize ethics approval
                and begin pilot study.
              </p>
              <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                View Notes
              </Button>
            </div>

            <div className="border rounded-lg p-4">
              <div className="flex justify-between items-start mb-2">
                <h4 className="font-medium">Methodology Discussion</h4>
                <Badge variant="secondary">Completed</Badge>
              </div>
              <p className="text-sm text-muted-foreground mb-2">March 13, 2024 • 60 minutes</p>
              <p className="text-sm">
                Deep dive into research methodology. Reviewed literature gaps and refined research questions. Discussed
                statistical analysis approach.
              </p>
              <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                View Notes
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Calendar className="w-4 h-4 mr-2" />
              Request Meeting
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Clock className="w-4 h-4 mr-2" />
              Set Availability
            </Button>
            <Button className="w-full justify-start bg-transparent" variant="outline">
              <Video className="w-4 h-4 mr-2" />
              Join Current Meeting
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
