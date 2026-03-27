"use client"

import type React from "react"

import { useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Upload, FileText, CheckCircle, AlertCircle, ArrowRight, Home } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface ExtractedData {
  title: string
  abstract: string
  objectives: string[]
  researchQuestions: string[]
  supervisor: string
  methodology: string
  deliverables: string[]
  timeline: string
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile && selectedFile.type === "application/pdf") {
      setFile(selectedFile)
      setError(null)
    } else {
      setError("Please select a valid PDF file.")
    }
  }, [])

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    const droppedFile = event.dataTransfer.files[0]
    if (droppedFile && droppedFile.type === "application/pdf") {
      setFile(droppedFile)
      setError(null)
    } else {
      setError("Please drop a valid PDF file.")
    }
  }, [])

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
  }, [])

  const processFile = async () => {
    if (!file) return

    setIsProcessing(true)
    setProgress(0)
    setError(null)

    try {
      // Simulate PDF processing with progress updates
      const steps = [
        { message: "Uploading file...", progress: 20 },
        { message: "Extracting text content...", progress: 40 },
        { message: "Analyzing document structure...", progress: 60 },
        { message: "Identifying key components...", progress: 80 },
        { message: "Generating insights...", progress: 100 },
      ]

      for (const step of steps) {
        await new Promise((resolve) => setTimeout(resolve, 1000))
        setProgress(step.progress)
      }

      // Simulate extracted data (in real implementation, this would come from PDF processing)
      const mockData: ExtractedData = {
        title: "Machine Learning Applications in Educational Technology: A Comprehensive Study",
        abstract:
          "This research investigates the implementation and effectiveness of machine learning algorithms in educational technology platforms, focusing on personalized learning experiences and student performance prediction.",
        objectives: [
          "Analyze current ML applications in EdTech",
          "Develop a personalized learning recommendation system",
          "Evaluate the impact on student engagement and performance",
          "Propose best practices for ML integration in education",
        ],
        researchQuestions: [
          "How can machine learning improve personalized learning experiences?",
          "What are the key factors that influence student engagement in ML-powered EdTech platforms?",
          "How effective are ML algorithms in predicting student performance?",
        ],
        supervisor: "Dr. Sarah Johnson, Department of Computer Science",
        methodology:
          "Mixed-methods approach combining quantitative analysis of student performance data with qualitative interviews and surveys. Implementation of A/B testing for the recommendation system.",
        deliverables: [
          "Literature Review (Week 4)",
          "System Design Document (Week 8)",
          "Prototype Implementation (Week 12)",
          "User Testing Results (Week 16)",
          "Final Thesis (Week 20)",
        ],
        timeline: "20 weeks (September 2024 - February 2025)",
      }

      setExtractedData(mockData)
    } catch (err) {
      setError("Failed to process the PDF file. Please try again.")
    } finally {
      setIsProcessing(false)
    }
  }

  const proceedToPlanning = () => {
    // In a real app, you'd save the extracted data to state management or database
    router.push("/timeline")
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">AcademicPlanner</h1>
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
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">Upload Your Project Brief</h1>
            <p className="text-gray-600">
              Upload your PDF project brief to automatically extract key information and generate your personalized
              research plan.
            </p>
          </div>

          {!extractedData ? (
            <div className="grid lg:grid-cols-2 gap-8">
              {/* Upload Section */}
              <Card>
                <CardHeader>
                  <CardTitle>Upload PDF Document</CardTitle>
                  <CardDescription>Drag and drop your project brief or click to select a file</CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors cursor-pointer"
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onClick={() => document.getElementById("file-input")?.click()}
                  >
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    {file ? (
                      <div>
                        <p className="text-sm font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    ) : (
                      <div>
                        <p className="text-sm text-gray-600 mb-2">Drop your PDF here, or click to browse</p>
                        <p className="text-xs text-gray-400">Supports PDF files up to 10MB</p>
                      </div>
                    )}
                    <input id="file-input" type="file" accept=".pdf" onChange={handleFileUpload} className="hidden" />
                  </div>

                  {error && (
                    <Alert className="mt-4" variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>{error}</AlertDescription>
                    </Alert>
                  )}

                  {file && !isProcessing && (
                    <Button onClick={processFile} className="w-full mt-4">
                      <FileText className="w-4 h-4 mr-2" />
                      Process Document
                    </Button>
                  )}

                  {isProcessing && (
                    <div className="mt-4 space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Processing document...</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} className="w-full" />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Instructions */}
              <Card>
                <CardHeader>
                  <CardTitle>What We Extract</CardTitle>
                  <CardDescription>
                    Our AI will automatically identify and extract the following information from your project brief:
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-sm">Project title and abstract</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-sm">Research objectives and questions</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-sm">Supervisor information</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-sm">Proposed methodology</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-sm">Deliverables and timeline</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-500" />
                      <span className="text-sm">Evaluation criteria</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            /* Extracted Data Display */
            <div className="space-y-6">
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Successfully extracted information from your project brief! Review the details below and proceed to
                  generate your timeline.
                </AlertDescription>
              </Alert>

              <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Project Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-sm text-gray-700 mb-1">Title</h4>
                      <p className="text-sm">{extractedData.title}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-gray-700 mb-1">Abstract</h4>
                      <p className="text-sm text-gray-600">{extractedData.abstract}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-gray-700 mb-1">Supervisor</h4>
                      <p className="text-sm">{extractedData.supervisor}</p>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-gray-700 mb-1">Timeline</h4>
                      <Badge variant="secondary">{extractedData.timeline}</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Research Components</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-semibold text-sm text-gray-700 mb-2">Objectives</h4>
                      <ul className="text-sm space-y-1">
                        {extractedData.objectives.map((obj, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="text-blue-500 mt-1">•</span>
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-gray-700 mb-2">Research Questions</h4>
                      <ul className="text-sm space-y-1">
                        {extractedData.researchQuestions.map((question, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="text-purple-500 mt-1">•</span>
                            <span>{question}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Methodology</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">{extractedData.methodology}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Key Deliverables</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-sm space-y-2">
                      {extractedData.deliverables.map((deliverable, index) => (
                        <li key={index} className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>{deliverable}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-center">
                <Button
                  onClick={proceedToPlanning}
                  size="lg"
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  Generate Timeline & Research Plan
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
