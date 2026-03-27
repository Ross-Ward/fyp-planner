"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, BookOpen, Download, ExternalLink, FileText, Link } from "lucide-react"

export default function StudentResources() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Resources</h1>
          <p className="text-muted-foreground">Academic templates, tools, and references</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input placeholder="Search resources..." className="pl-10 w-64" />
          </div>
        </div>
      </div>

      <Tabs defaultValue="templates" className="space-y-4">
        <TabsList>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="tools">Tools</TabsTrigger>
          <TabsTrigger value="references">References</TabsTrigger>
          <TabsTrigger value="guidelines">Guidelines</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Research Proposal Template</CardTitle>
                <CardDescription>Standard template for research proposals</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>DOCX • 45 KB</span>
                  </div>
                  <p className="text-sm">
                    Comprehensive template including sections for literature review, methodology, timeline, and budget.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                    <Button size="sm" variant="outline">
                      Preview
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Literature Review Template</CardTitle>
                <CardDescription>Structured format for literature reviews</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>DOCX • 38 KB</span>
                  </div>
                  <p className="text-sm">
                    Template with sections for thematic analysis, critical evaluation, and synthesis of sources.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                    <Button size="sm" variant="outline">
                      Preview
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Progress Report Template</CardTitle>
                <CardDescription>Monthly progress tracking format</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="w-4 h-4" />
                    <span>DOCX • 32 KB</span>
                  </div>
                  <p className="text-sm">
                    Template for regular progress updates including achievements, challenges, and next steps.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                    <Button size="sm" variant="outline">
                      Preview
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="tools" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Citation Manager</CardTitle>
                <CardDescription>Manage your references and citations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Built-in tool for organizing references, generating citations, and creating bibliographies.
                  </p>
                  <div className="flex gap-2">
                    <Button>Open Tool</Button>
                    <Button variant="outline">Learn More</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Research Timeline Generator</CardTitle>
                <CardDescription>Create project timelines and milestones</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Interactive tool for planning your research timeline with automated milestone suggestions.
                  </p>
                  <div className="flex gap-2">
                    <Button>Open Tool</Button>
                    <Button variant="outline">View Examples</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Statistical Analysis Helper</CardTitle>
                <CardDescription>Guidance for statistical methods</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Interactive guide to help choose appropriate statistical tests and analysis methods.
                  </p>
                  <div className="flex gap-2">
                    <Button>Open Tool</Button>
                    <Button variant="outline">Documentation</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Plagiarism Checker</CardTitle>
                <CardDescription>Check your work for originality</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Upload documents to check for potential plagiarism and get originality reports.
                  </p>
                  <div className="flex gap-2">
                    <Button>Upload Document</Button>
                    <Button variant="outline">How it Works</Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="references" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Recommended Reading</CardTitle>
              <CardDescription>Curated resources for your research area</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium">Machine Learning in Healthcare: A Review</h4>
                  <Badge variant="outline">Recent</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  Authors: Johnson, A., Smith, B., et al. • Nature Medicine • 2024
                </p>
                <p className="text-sm mb-3">
                  Comprehensive review of current applications and future directions of ML in healthcare settings.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Paper
                  </Button>
                  <Button size="sm" variant="outline">
                    <Link className="w-4 h-4 mr-2" />
                    Add to Citations
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg p-4">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-medium">Ethical Considerations in AI Research</h4>
                  <Badge variant="outline">Recommended</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  Authors: Davis, C., Wilson, D. • IEEE Ethics • 2023
                </p>
                <p className="text-sm mb-3">
                  Framework for addressing ethical challenges in artificial intelligence research projects.
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View Paper
                  </Button>
                  <Button size="sm" variant="outline">
                    <Link className="w-4 h-4 mr-2" />
                    Add to Citations
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="guidelines" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Academic Writing Guidelines</CardTitle>
                <CardDescription>Standards for academic writing</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Comprehensive guide covering structure, style, citations, and formatting requirements.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <BookOpen className="w-4 h-4 mr-2" />
                      Read Guide
                    </Button>
                    <Button size="sm" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Research Ethics Guidelines</CardTitle>
                <CardDescription>Ethical standards and procedures</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Guidelines for conducting ethical research including consent, data protection, and reporting.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <BookOpen className="w-4 h-4 mr-2" />
                      Read Guide
                    </Button>
                    <Button size="sm" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Submission Guidelines</CardTitle>
                <CardDescription>Requirements for assignments</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Detailed requirements for formatting, submission deadlines, and assessment criteria.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <BookOpen className="w-4 h-4 mr-2" />
                      Read Guide
                    </Button>
                    <Button size="sm" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Presentation Guidelines</CardTitle>
                <CardDescription>Standards for academic presentations</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Best practices for creating and delivering effective academic presentations.
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm">
                      <BookOpen className="w-4 h-4 mr-2" />
                      Read Guide
                    </Button>
                    <Button size="sm" variant="outline">
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
