"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { Send, Users, Megaphone } from "lucide-react"

export default function LecturerCommunication() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Communication Hub</h1>
          <p className="text-muted-foreground">Manage conversations and announcements</p>
        </div>
        <Button>
          <Megaphone className="w-4 h-4 mr-2" />
          New Announcement
        </Button>
      </div>

      <Tabs defaultValue="chats" className="space-y-4">
        <TabsList>
          <TabsTrigger value="chats">Active Chats (5)</TabsTrigger>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Messaging</TabsTrigger>
        </TabsList>

        <TabsContent value="chats">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Chat List */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="text-lg">Student Conversations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-3 p-2 rounded-lg bg-blue-50 border border-blue-200">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src="/placeholder.svg?height=32&width=32" />
                    <AvatarFallback>SJ</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Sarah Johnson</p>
                    <p className="text-xs text-muted-foreground truncate">About methodology...</p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    2
                  </Badge>
                </div>

                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src="/placeholder.svg?height=32&width=32" />
                    <AvatarFallback>MK</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Michael Kim</p>
                    <p className="text-xs text-muted-foreground truncate">Meeting request...</p>
                  </div>
                  <Badge variant="destructive" className="text-xs">
                    1
                  </Badge>
                </div>

                <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-50">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src="/placeholder.svg?height=32&width=32" />
                    <AvatarFallback>EP</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Emma Parker</p>
                    <p className="text-xs text-muted-foreground truncate">Thank you for...</p>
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
                      <AvatarFallback>SJ</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">Sarah Johnson</CardTitle>
                      <CardDescription>MSc Computer Science • Last seen 10 minutes ago</CardDescription>
                    </div>
                  </div>
                  <Button variant="outline" size="sm">
                    View Profile
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {/* Chat Messages */}
                <div className="h-96 overflow-y-auto p-4 space-y-4">
                  <div className="flex justify-start">
                    <div className="max-w-xs bg-gray-100 rounded-lg p-3">
                      <p className="text-sm">
                        Hi Dr. Smith, I have a question about the methodology section. Should I include the pilot study
                        details?
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">Sarah • 2:30 PM</p>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="max-w-xs bg-blue-500 text-white rounded-lg p-3">
                      <p className="text-sm">
                        Yes, definitely include the pilot study. It shows your preliminary validation of the approach.
                        Make sure to discuss any adjustments you made based on the pilot results.
                      </p>
                      <p className="text-xs text-blue-100 mt-1">You • 2:45 PM</p>
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-xs bg-gray-100 rounded-lg p-3">
                      <p className="text-sm">Perfect! Should I also include the statistical power analysis?</p>
                      <p className="text-xs text-muted-foreground mt-1">Sarah • 3:00 PM</p>
                    </div>
                  </div>
                </div>

                {/* Message Input */}
                <div className="border-t p-4">
                  <div className="flex space-x-2">
                    <Input placeholder="Type your response..." className="flex-1" />
                    <Button>
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="announcements" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Create Announcement</CardTitle>
                <CardDescription>Send updates to all students</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Title</label>
                  <Input placeholder="Announcement title..." className="mt-1" />
                </div>
                <div>
                  <label className="text-sm font-medium">Message</label>
                  <Textarea placeholder="Type your announcement..." className="mt-1" rows={4} />
                </div>
                <div>
                  <label className="text-sm font-medium">Recipients</label>
                  <select className="w-full mt-1 p-2 border rounded-md">
                    <option>All Students</option>
                    <option>MSc Students Only</option>
                    <option>PhD Students Only</option>
                    <option>Specific Students</option>
                  </select>
                </div>
                <Button className="w-full">
                  <Megaphone className="w-4 h-4 mr-2" />
                  Send Announcement
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recent Announcements</CardTitle>
                <CardDescription>Your latest announcements</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="border rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">Deadline Reminder</h4>
                    <Badge variant="outline">All Students</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Don't forget that methodology drafts are due next week...
                  </p>
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>Sent 2 hours ago</span>
                    <span>12 recipients</span>
                  </div>
                </div>

                <div className="border rounded-lg p-3">
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">New Resources Available</h4>
                    <Badge variant="outline">MSc Students</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    I've uploaded additional reading materials on ethics...
                  </p>
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span>Sent 1 day ago</span>
                    <span>8 recipients</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bulk" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Bulk Messaging</CardTitle>
              <CardDescription>Send messages to multiple students</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Select Students</label>
                  <div className="mt-2 space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" />
                      <span className="text-sm">Sarah Johnson</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" />
                      <span className="text-sm">Michael Kim</span>
                    </label>
                    <label className="flex items-center space-x-2">
                      <input type="checkbox" />
                      <span className="text-sm">Emma Parker</span>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Message Template</label>
                  <select className="w-full mt-1 p-2 border rounded-md">
                    <option>Custom Message</option>
                    <option>Deadline Reminder</option>
                    <option>Meeting Request</option>
                    <option>Feedback Available</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Message</label>
                <Textarea placeholder="Type your message..." className="mt-1" rows={4} />
              </div>

              <div className="flex gap-2">
                <Button>
                  <Users className="w-4 h-4 mr-2" />
                  Send to Selected
                </Button>
                <Button variant="outline">Save as Template</Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Communication Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Communication Analytics</CardTitle>
          <CardDescription>Your communication patterns and response times</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold">2.4h</div>
              <div className="text-sm text-muted-foreground">Avg Response Time</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">24</div>
              <div className="text-sm text-muted-foreground">Messages This Week</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">5</div>
              <div className="text-sm text-muted-foreground">Active Conversations</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold">98%</div>
              <div className="text-sm text-muted-foreground">Response Rate</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
