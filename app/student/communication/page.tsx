"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Send, Calendar, Bell, Phone, Video } from "lucide-react"

export default function StudentCommunication() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Communication Hub</h1>
          <p className="text-muted-foreground">Stay connected with your supervisor</p>
        </div>
        <Button>
          <Calendar className="w-4 h-4 mr-2" />
          Schedule Meeting
        </Button>
      </div>

      <Tabs defaultValue="chat" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chat">Chat</TabsTrigger>
          <TabsTrigger value="meetings">Meetings</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
        </TabsList>

        <TabsContent value="chat">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Chat List */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Conversations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-3 p-2 rounded-lg bg-blue-50 border border-blue-200">
                  <Avatar>
                    <AvatarImage src="/placeholder.svg?height=40&width=40" />
                    <AvatarFallback>DS</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Dr. Smith</p>
                    <p className="text-xs text-muted-foreground truncate">Thanks for the update...</p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    2
                  </Badge>
                </div>
                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
                  <Avatar>
                    <AvatarImage src="/placeholder.svg?height=40&width=40" />
                    <AvatarFallback>AD</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Admin</p>
                    <p className="text-xs text-muted-foreground truncate">Deadline reminder...</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Chat Window */}
            <Card className="lg:col-span-3">
              <CardHeader className="border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar>
                      <AvatarImage src="/placeholder.svg?height=40&width=40" />
                      <AvatarFallback>DS</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">Dr. Smith</CardTitle>
                      <CardDescription>Online • Last seen 5 minutes ago</CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm">
                      <Phone className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm">
                      <Video className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* Chat Messages */}
                <div className="h-96 overflow-y-auto p-4 space-y-4">
                  <div className="flex justify-start">
                    <div className="max-w-xs bg-gray-100 rounded-lg p-3">
                      <p className="text-sm">Hi Sarah, how is the methodology section coming along?</p>
                      <p className="text-xs text-muted-foreground mt-1">Dr. Smith • 2:30 PM</p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="max-w-xs bg-blue-500 text-white rounded-lg p-3">
                      <p className="text-sm">
                        Hi Dr. Smith! I'm making good progress. I've outlined the main approach and I'm working on the
                        data collection procedures.
                      </p>
                      <p className="text-xs text-blue-100 mt-1">You • 2:45 PM</p>
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-xs bg-gray-100 rounded-lg p-3">
                      <p className="text-sm">
                        That's great to hear! Don't forget to include the ethical considerations section. When do you
                        think you'll have a draft ready?
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">Dr. Smith • 3:00 PM</p>
                    </div>
                  </div>
                </div>

                {/* Message Input */}
                <div className="border-t p-4">
                  <div className="flex space-x-2">
                    <Input placeholder="Type your message..." className="flex-1" />
                    <Button>
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="meetings">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Meetings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium">Weekly Supervision</h4>
                      <p className="text-sm text-muted-foreground">Tomorrow, 2:00 PM - 3:00 PM</p>
                    </div>
                    <Badge variant="default">Confirmed</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">Discuss methodology progress and next steps</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline">
                      Join Meeting
                    </Button>
                    <Button size="sm" variant="outline">
                      Reschedule
                    </Button>
                  </div>
                </div>
                <div className="border rounded-lg p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-medium">Progress Review</h4>
                      <p className="text-sm text-muted-foreground">April 25, 10:00 AM - 11:00 AM</p>
                    </div>
                    <Badge variant="outline">Pending</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">Mid-semester progress evaluation</p>
                  <Button size="sm" variant="outline">
                    View Details
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Meeting History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-medium">Weekly Supervision</h4>
                  <p className="text-sm text-muted-foreground">March 20, 2024</p>
                  <p className="text-xs text-muted-foreground">Duration: 45 minutes</p>
                </div>
                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-medium">Methodology Discussion</h4>
                  <p className="text-sm text-muted-foreground">March 13, 2024</p>
                  <p className="text-xs text-muted-foreground">Duration: 60 minutes</p>
                </div>
                <Button variant="outline" className="w-full bg-transparent">
                  View All Meetings
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="announcements">
          <Card>
            <CardHeader>
              <CardTitle>Announcements</CardTitle>
              <CardDescription>Important updates and notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Bell className="w-5 h-5 text-blue-500 mt-1" />
                  <div className="flex-1">
                    <h4 className="font-medium">Deadline Reminder</h4>
                    <p className="text-sm text-muted-foreground">
                      Don't forget that your methodology draft is due in 5 days. Please submit it through the
                      submissions portal.
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">Posted 2 hours ago</p>
                  </div>
                </div>
              </div>
              <div className="border rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Bell className="w-5 h-5 text-green-500 mt-1" />
                  <div className="flex-1">
                    <h4 className="font-medium">New Resources Available</h4>
                    <p className="text-sm text-muted-foreground">
                      I've uploaded some additional reading materials on machine learning ethics to the resources
                      section.
                    </p>
                    <p className="text-xs text-muted-foreground mt-2">Posted 1 day ago</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
