"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { FileText, Download, Eye, Search, BookOpen, Home, Copy, Star, Filter } from "lucide-react"
import Link from "next/link"

interface Template {
  id: string
  title: string
  description: string
  category: "proposal" | "literature" | "methodology" | "results" | "conclusion" | "citation"
  type: "markdown" | "latex" | "word"
  difficulty: "beginner" | "intermediate" | "advanced"
  downloads: number
  rating: number
  tags: string[]
}

const mockTemplates: Template[] = [
  {
    id: "1",
    title: "Research Proposal Template",
    description: "Comprehensive template for academic research proposals with all required sections",
    category: "proposal",
    type: "markdown",
    difficulty: "beginner",
    downloads: 1250,
    rating: 4.8,
    tags: ["proposal", "academic", "research"],
  },
  {
    id: "2",
    title: "Literature Review Structure",
    description: "Systematic approach to organizing and writing literature reviews",
    category: "literature",
    type: "markdown",
    difficulty: "intermediate",
    downloads: 980,
    rating: 4.6,
    tags: ["literature", "review", "systematic"],
  },
  {
    id: "3",
    title: "Methodology Chapter Template",
    description: "Detailed template for methodology sections with research design frameworks",
    category: "methodology",
    type: "latex",
    difficulty: "advanced",
    downloads: 750,
    rating: 4.9,
    tags: ["methodology", "research design", "framework"],
  },
  {
    id: "4",
    title: "APA Citation Guide",
    description: "Complete guide and examples for APA 7th edition citations",
    category: "citation",
    type: "markdown",
    difficulty: "beginner",
    downloads: 2100,
    rating: 4.7,
    tags: ["APA", "citation", "referencing"],
  },
  {
    id: "5",
    title: "Results & Analysis Template",
    description: "Template for presenting research findings with statistical analysis",
    category: "results",
    type: "markdown",
    difficulty: "intermediate",
    downloads: 650,
    rating: 4.5,
    tags: ["results", "analysis", "statistics"],
  },
  {
    id: "6",
    title: "Thesis Conclusion Framework",
    description: "Structure for writing impactful conclusions and recommendations",
    category: "conclusion",
    type: "markdown",
    difficulty: "intermediate",
    downloads: 890,
    rating: 4.4,
    tags: ["conclusion", "recommendations", "thesis"],
  },
]

const citationGuidelines = {
  apa: {
    title: "APA 7th Edition",
    description: "American Psychological Association style guide",
    examples: [
      "Book: Author, A. A. (Year). Title of work. Publisher.",
      "Journal: Author, A. A. (Year). Title of article. Title of Journal, Volume(Issue), pages.",
      "Website: Author, A. A. (Year, Month Date). Title of page. Site Name. URL",
    ],
  },
  mla: {
    title: "MLA 8th Edition",
    description: "Modern Language Association style guide",
    examples: [
      "Book: Author. Title of Book. Publisher, Year.",
      'Journal: Author. "Title of Article." Title of Journal, vol. #, no. #, Year, pp. #-#.',
      'Website: Author. "Title of Page." Website Name, Date, URL.',
    ],
  },
  harvard: {
    title: "Harvard Referencing",
    description: "Harvard author-date referencing system",
    examples: [
      "Book: Author, A.A. (Year) Title of book. Place: Publisher.",
      "Journal: Author, A.A. (Year) 'Title of article', Title of Journal, vol(issue), pp. #-#.",
      "Website: Author, A.A. (Year) Title of webpage. Available at: URL (Accessed: date).",
    ],
  },
}

export default function TemplatesPage() {
  const [templates] = useState<Template[]>(mockTemplates)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)

  const filteredTemplates = templates.filter((template) => {
    const matchesSearch =
      template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      template.tags.some((tag) => tag.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchesCategory = selectedCategory === "all" || template.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "proposal":
        return "bg-blue-100 text-blue-800"
      case "literature":
        return "bg-green-100 text-green-800"
      case "methodology":
        return "bg-purple-100 text-purple-800"
      case "results":
        return "bg-orange-100 text-orange-800"
      case "conclusion":
        return "bg-red-100 text-red-800"
      case "citation":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner":
        return "bg-green-100 text-green-800"
      case "intermediate":
        return "bg-yellow-100 text-yellow-800"
      case "advanced":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">Academic Templates</h1>
            </Link>
            <Button variant="outline" asChild>
              <Link href="/">
                <Home className="w-4 h-4 mr-2" />
                Home
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Academic Templates & Guidelines</h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Access professionally crafted templates for every stage of your research project, along with comprehensive
              citation guidelines and academic writing best practices.
            </p>
          </div>

          <Tabs defaultValue="templates" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="templates">Templates</TabsTrigger>
              <TabsTrigger value="citations">Citation Guidelines</TabsTrigger>
              <TabsTrigger value="guidelines">Writing Guidelines</TabsTrigger>
            </TabsList>

            <TabsContent value="templates" className="space-y-6">
              {/* Search and Filters */}
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search templates..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-gray-500" />
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm"
                  >
                    <option value="all">All Categories</option>
                    <option value="proposal">Proposal</option>
                    <option value="literature">Literature Review</option>
                    <option value="methodology">Methodology</option>
                    <option value="results">Results</option>
                    <option value="conclusion">Conclusion</option>
                    <option value="citation">Citation</option>
                  </select>
                </div>
              </div>

              {/* Templates Grid */}
              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <div className="grid md:grid-cols-2 gap-6">
                    {filteredTemplates.map((template) => (
                      <Card key={template.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                        <CardHeader>
                          <div className="flex items-start justify-between mb-2">
                            <CardTitle className="text-lg">{template.title}</CardTitle>
                            <div className="flex items-center space-x-1">
                              <Star className="w-4 h-4 text-yellow-500 fill-current" />
                              <span className="text-sm text-gray-600">{template.rating}</span>
                            </div>
                          </div>
                          <CardDescription>{template.description}</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="flex flex-wrap gap-2 mb-4">
                            <Badge className={getCategoryColor(template.category)}>{template.category}</Badge>
                            <Badge className={getDifficultyColor(template.difficulty)}>{template.difficulty}</Badge>
                            <Badge variant="outline">{template.type}</Badge>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-500">{template.downloads} downloads</span>
                            <div className="flex space-x-2">
                              <Button size="sm" variant="outline" onClick={() => setSelectedTemplate(template)}>
                                <Eye className="w-4 h-4 mr-1" />
                                Preview
                              </Button>
                              <Button size="sm">
                                <Download className="w-4 h-4 mr-1" />
                                Download
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Template Preview */}
                <div>
                  <Card className="sticky top-4">
                    <CardHeader>
                      <CardTitle>{selectedTemplate ? "Template Preview" : "Select a Template"}</CardTitle>
                      <CardDescription>
                        {selectedTemplate ? "Preview and download options" : "Click on a template to preview"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {selectedTemplate ? (
                        <div className="space-y-4">
                          <div>
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Template Details</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span className="text-gray-600">Category:</span>
                                <Badge className={getCategoryColor(selectedTemplate.category)}>
                                  {selectedTemplate.category}
                                </Badge>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Difficulty:</span>
                                <Badge className={getDifficultyColor(selectedTemplate.difficulty)}>
                                  {selectedTemplate.difficulty}
                                </Badge>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Format:</span>
                                <span className="font-medium">{selectedTemplate.type}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-600">Downloads:</span>
                                <span className="font-medium">{selectedTemplate.downloads}</span>
                              </div>
                            </div>
                          </div>

                          <div>
                            <h4 className="font-semibold text-sm text-gray-700 mb-2">Tags</h4>
                            <div className="flex flex-wrap gap-1">
                              {selectedTemplate.tags.map((tag, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Button className="w-full">
                              <Download className="w-4 h-4 mr-2" />
                              Download Template
                            </Button>
                            <Button variant="outline" className="w-full bg-transparent">
                              <Copy className="w-4 h-4 mr-2" />
                              Copy to Clipboard
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                          <p>Select a template from the list to preview its details and download options.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="citations">
              <div className="grid md:grid-cols-3 gap-6">
                {Object.entries(citationGuidelines).map(([key, guide]) => (
                  <Card key={key}>
                    <CardHeader>
                      <CardTitle>{guide.title}</CardTitle>
                      <CardDescription>{guide.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <h4 className="font-semibold text-sm">Examples:</h4>
                        {guide.examples.map((example, index) => (
                          <div key={index} className="p-3 bg-gray-50 rounded text-sm">
                            {example}
                          </div>
                        ))}
                        <Button variant="outline" className="w-full mt-4 bg-transparent">
                          <Download className="w-4 h-4 mr-2" />
                          Download {guide.title} Guide
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="guidelines">
              <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Academic Writing Do's</CardTitle>
                    <CardDescription>Best practices for academic writing</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start space-x-2">
                        <span className="text-green-500 mt-1">✓</span>
                        <span>Use clear, concise language and avoid jargon</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-green-500 mt-1">✓</span>
                        <span>Support arguments with credible sources</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-green-500 mt-1">✓</span>
                        <span>Maintain consistent formatting and citation style</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-green-500 mt-1">✓</span>
                        <span>Use active voice when appropriate</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-green-500 mt-1">✓</span>
                        <span>Structure paragraphs with clear topic sentences</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-green-500 mt-1">✓</span>
                        <span>Proofread and edit multiple times</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Academic Writing Don'ts</CardTitle>
                    <CardDescription>Common mistakes to avoid</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-start space-x-2">
                        <span className="text-red-500 mt-1">✗</span>
                        <span>Don't use contractions or informal language</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-red-500 mt-1">✗</span>
                        <span>Avoid plagiarism - always cite sources</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-red-500 mt-1">✗</span>
                        <span>Don't use overly complex sentences</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-red-500 mt-1">✗</span>
                        <span>Avoid first person unless specifically required</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-red-500 mt-1">✗</span>
                        <span>Don't make unsupported claims</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-red-500 mt-1">✗</span>
                        <span>Avoid repetitive or redundant content</span>
                      </li>
                    </ul>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Plagiarism Prevention</CardTitle>
                    <CardDescription>Guidelines to maintain academic integrity</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 text-sm">
                      <div className="p-3 bg-red-50 border border-red-200 rounded">
                        <h4 className="font-semibold text-red-800 mb-1">What is Plagiarism?</h4>
                        <p className="text-red-700">
                          Using someone else's work, ideas, or words without proper attribution.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h4 className="font-semibold">Prevention Tips:</h4>
                        <ul className="space-y-1 ml-4">
                          <li>• Always cite your sources</li>
                          <li>• Use quotation marks for direct quotes</li>
                          <li>• Paraphrase properly and cite</li>
                          <li>• Keep detailed notes during research</li>
                          <li>• Use plagiarism detection tools</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Research Ethics Checklist</CardTitle>
                    <CardDescription>Ensure your research meets ethical standards</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" className="rounded" />
                        <span>Obtained necessary ethical approvals</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" className="rounded" />
                        <span>Informed consent from participants</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" className="rounded" />
                        <span>Data privacy and confidentiality measures</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" className="rounded" />
                        <span>Risk assessment completed</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" className="rounded" />
                        <span>Data storage and retention plan</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input type="checkbox" className="rounded" />
                        <span>Conflict of interest declaration</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
