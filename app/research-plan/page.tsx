"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Download, Edit, Home, Calendar, BookOpen, CheckSquare, Clock } from "lucide-react"
import Link from "next/link"

const researchPlanMarkdown = `# Research Plan: Machine Learning Applications in Educational Technology

## Project Overview
**Title:** Machine Learning Applications in Educational Technology: A Comprehensive Study  
**Student:** [Your Name]  
**Supervisor:** Dr. Sarah Johnson, Department of Computer Science  
**Duration:** 20 weeks (September 2024 - February 2025)  
**Submission Deadline:** March 15, 2025

## Research Aim and Objectives

### Primary Research Aim
To investigate the implementation and effectiveness of machine learning algorithms in educational technology platforms, focusing on personalized learning experiences and student performance prediction.

### Specific Objectives
1. **Analyze Current ML Applications in EdTech**
   - Conduct comprehensive literature review of existing ML implementations
   - Identify key trends and gaps in current research
   - Timeline: Weeks 1-4

2. **Develop Personalized Learning Recommendation System**
   - Design and implement ML-based recommendation algorithms
   - Create prototype system for testing
   - Timeline: Weeks 8-12

3. **Evaluate Impact on Student Engagement and Performance**
   - Design and conduct user studies
   - Analyze quantitative and qualitative data
   - Timeline: Weeks 13-16

4. **Propose Best Practices for ML Integration**
   - Synthesize findings into actionable recommendations
   - Develop implementation framework
   - Timeline: Weeks 17-20

## Research Questions

### Primary Research Questions
1. How can machine learning improve personalized learning experiences in educational technology platforms?
2. What are the key factors that influence student engagement in ML-powered EdTech platforms?
3. How effective are ML algorithms in predicting student performance compared to traditional methods?

### Secondary Research Questions
- What ethical considerations must be addressed when implementing ML in education?
- How do different ML algorithms compare in terms of accuracy and user satisfaction?
- What are the technical and pedagogical barriers to ML adoption in educational institutions?

## Methodology

### Research Design
Mixed-methods approach combining:
- **Quantitative Analysis:** Statistical analysis of student performance data
- **Qualitative Research:** Interviews and surveys with students and educators
- **Experimental Design:** A/B testing of recommendation system

### Data Collection Methods
1. **Literature Review:** Systematic review of academic databases
2. **System Development:** Agile development methodology
3. **User Testing:** Controlled experiments with student participants
4. **Interviews:** Semi-structured interviews with educators and students

### Ethical Considerations
- Ethics approval obtained from University Research Ethics Committee
- Informed consent from all participants
- Data anonymization and secure storage protocols
- GDPR compliance for data handling

## Week-by-Week Task Plan

### Phase 1: Foundation (Weeks 1-4)
**Week 1-2: Project Setup**
- [ ] Finalize research proposal
- [ ] Set up research tools and software
- [ ] Create project repository and documentation
- [ ] Schedule regular supervisor meetings

**Week 3-4: Literature Review**
- [ ] Database searches (IEEE, ACM, Springer)
- [ ] Initial paper screening and selection
- [ ] Begin systematic literature review
- [ ] Create reference management system

### Phase 2: Research and Development (Weeks 5-12)
**Week 5-6: Literature Analysis**
- [ ] Complete literature review
- [ ] Identify research gaps
- [ ] Refine research questions
- [ ] Submit ethics application

**Week 7-8: System Design**
- [ ] Design system architecture
- [ ] Select ML algorithms and frameworks
- [ ] Create technical specifications
- [ ] Set up development environment

**Week 9-10: Implementation Phase 1**
- [ ] Develop core recommendation engine
- [ ] Implement data preprocessing modules
- [ ] Create user interface mockups
- [ ] Conduct initial testing

**Week 11-12: Implementation Phase 2**
- [ ] Complete system implementation
- [ ] Integrate ML algorithms
- [ ] Develop evaluation metrics
- [ ] Prepare for user testing

### Phase 3: Evaluation (Weeks 13-16)
**Week 13-14: Data Collection**
- [ ] Recruit study participants
- [ ] Conduct user testing sessions
- [ ] Collect performance data
- [ ] Administer surveys and interviews

**Week 15-16: Data Analysis**
- [ ] Statistical analysis of quantitative data
- [ ] Qualitative analysis of interviews
- [ ] Compare system performance metrics
- [ ] Validate research hypotheses

### Phase 4: Documentation (Weeks 17-20)
**Week 17-18: Thesis Writing**
- [ ] Write methodology and results chapters
- [ ] Create visualizations and charts
- [ ] Draft discussion and conclusions
- [ ] Prepare preliminary findings presentation

**Week 19-20: Finalization**
- [ ] Complete thesis writing
- [ ] Supervisor review and feedback
- [ ] Final revisions and formatting
- [ ] Prepare for viva presentation

## Key Deliverables

### Academic Deliverables
1. **Literature Review** (Week 6)
   - 15-20 page comprehensive review
   - Minimum 50 peer-reviewed sources
   - Gap analysis and research positioning

2. **System Design Document** (Week 8)
   - Technical architecture specification
   - Algorithm selection justification
   - Implementation timeline

3. **Prototype System** (Week 12)
   - Functional ML recommendation system
   - User interface and documentation
   - Testing and validation results

4. **Research Findings Report** (Week 16)
   - Statistical analysis results
   - User study findings
   - Performance evaluation metrics

5. **Final Thesis** (Week 20)
   - Complete 80-100 page thesis
   - All chapters and appendices
   - Professional formatting and presentation

### Technical Deliverables
- Source code repository with documentation
- Dataset and preprocessing scripts
- Evaluation metrics and benchmarks
- User study materials and results

## Supervisor Meeting Schedule

### Regular Meetings
- **Frequency:** Bi-weekly (every 2 weeks)
- **Duration:** 1 hour
- **Format:** In-person or video call
- **Documentation:** Meeting minutes and action items

### Scheduled Meetings
1. **Week 2:** Project kickoff and planning
2. **Week 4:** Literature review progress
3. **Week 6:** Research design finalization
4. **Week 8:** System design review
5. **Week 10:** Implementation progress
6. **Week 12:** Prototype demonstration
7. **Week 14:** Data collection update
8. **Week 16:** Results discussion
9. **Week 18:** Thesis draft review
10. **Week 20:** Final submission preparation

### Meeting Preparation
- Prepare progress summary
- Identify challenges and blockers
- Prepare specific questions
- Share relevant documents in advance

## Reading List Management

### Primary Sources (Must Read)
1. **Foundations of ML in Education**
   - Chen, L. et al. (2023). "Machine Learning in Educational Technology: A Systematic Review"
   - Status: ✅ Read | Notes: Comprehensive overview, good starting point

2. **Personalized Learning Systems**
   - Rodriguez, M. (2022). "Adaptive Learning Technologies: Current State and Future Directions"
   - Status: 📖 Reading | Notes: Focus on chapters 3-5

3. **Student Performance Prediction**
   - Kim, S. & Park, J. (2023). "Predictive Analytics in Higher Education: A Meta-Analysis"
   - Status: 📋 To Read | Priority: High

### Secondary Sources (Supplementary)
- Educational data mining techniques
- Learning analytics frameworks
- Ethical AI in education
- User experience in EdTech

### Reference Management
- **Tool:** Zotero with institutional subscription
- **Organization:** Tagged by topic and methodology
- **Backup:** Regular exports to BibTeX format
- **Collaboration:** Shared library with supervisor

## Research Ethics Checklist

### Completed Items
- [x] Ethics application submitted and approved
- [x] Participant information sheets prepared
- [x] Consent forms designed and reviewed
- [x] Data protection impact assessment
- [x] Secure data storage solution implemented

### Pending Items
- [ ] Participant recruitment materials
- [ ] Data retention and disposal plan
- [ ] Risk assessment for user studies
- [ ] Supervisor approval for data collection

### Ongoing Responsibilities
- Regular ethics training updates
- Incident reporting procedures
- Data security monitoring
- Participant welfare checks

## Risk Management

### Identified Risks
1. **Technical Risks**
   - Algorithm performance issues
   - Data quality problems
   - System scalability challenges
   - Mitigation: Regular testing, backup algorithms

2. **Timeline Risks**
   - Delayed ethics approval
   - Participant recruitment challenges
   - Technical implementation delays
   - Mitigation: Buffer time, alternative approaches

3. **Data Risks**
   - Insufficient data quality
   - Privacy breaches
   - Participant withdrawal
   - Mitigation: Data validation, security protocols

### Contingency Plans
- Alternative data sources identified
- Simplified system version prepared
- Extended timeline options discussed
- Regular risk assessment reviews

## Success Metrics

### Academic Success
- Thesis grade: Target First Class (70%+)
- Publication potential: 1-2 conference papers
- Supervisor satisfaction: Regular positive feedback
- Viva performance: Confident defense

### Technical Success
- System functionality: All core features working
- Performance metrics: Baseline improvements achieved
- User satisfaction: Positive feedback scores
- Code quality: Well-documented, maintainable

### Personal Development
- Research skills enhancement
- Technical expertise growth
- Academic writing improvement
- Project management experience

## Resources and Tools

### Software and Platforms
- **Development:** Python, TensorFlow, Scikit-learn
- **Data Analysis:** R, SPSS, Jupyter Notebooks
- **Writing:** LaTeX, Overleaf, Grammarly
- **Project Management:** Notion, GitHub Projects
- **Reference Management:** Zotero

### Hardware Requirements
- High-performance computing access
- GPU resources for ML training
- Secure data storage solutions
- Backup and recovery systems

### Support Services
- University library resources
- IT support and training
- Statistical consulting services
- Writing center assistance

---

*This research plan is a living document and will be updated regularly based on progress and supervisor feedback.*

**Last Updated:** February 1, 2024  
**Next Review:** February 15, 2024  
**Version:** 1.2`

export default function ResearchPlanPage() {
  const [activeTab, setActiveTab] = useState("plan")

  const downloadMarkdown = () => {
    const element = document.createElement("a")
    const file = new Blob([researchPlanMarkdown], { type: "text/markdown" })
    element.href = URL.createObjectURL(file)
    element.download = "research-plan.md"
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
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
              <h1 className="text-xl font-bold text-gray-900">Research Plan</h1>
            </Link>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="sm">
                <Edit className="w-4 h-4 mr-2" />
                Edit Plan
              </Button>
              <Button onClick={downloadMarkdown} size="sm">
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
              <Button variant="outline" asChild>
                <Link href="/">
                  <Home className="w-4 h-4 mr-2" />
                  Home
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Personalized Research Plan</h1>
            <p className="text-gray-600">AI-generated comprehensive plan based on your project brief and timeline</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="plan">Full Plan</TabsTrigger>
              <TabsTrigger value="timeline">Timeline</TabsTrigger>
              <TabsTrigger value="tasks">Tasks</TabsTrigger>
              <TabsTrigger value="resources">Resources</TabsTrigger>
            </TabsList>

            <TabsContent value="plan">
              <div className="grid lg:grid-cols-4 gap-6">
                {/* Main Content */}
                <div className="lg:col-span-3">
                  <Card>
                    <CardHeader>
                      <CardTitle>Complete Research Plan</CardTitle>
                      <CardDescription>Comprehensive markdown document with all project details</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="prose max-w-none">
                        <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-6 rounded-lg overflow-auto max-h-96">
                          {researchPlanMarkdown}
                        </pre>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Quick Stats</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Duration</span>
                          <Badge variant="secondary">20 weeks</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Milestones</span>
                          <Badge variant="secondary">7 major</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Deliverables</span>
                          <Badge variant="secondary">5 key</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Meetings</span>
                          <Badge variant="secondary">10 scheduled</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Export Options</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Button onClick={downloadMarkdown} className="w-full bg-transparent" variant="outline">
                          <Download className="w-4 h-4 mr-2" />
                          Markdown (.md)
                        </Button>
                        <Button className="w-full bg-transparent" variant="outline">
                          <Download className="w-4 h-4 mr-2" />
                          PDF Document
                        </Button>
                        <Button className="w-full bg-transparent" variant="outline">
                          <Download className="w-4 h-4 mr-2" />
                          Word Document
                        </Button>
                        <Button className="w-full bg-transparent" variant="outline">
                          <Download className="w-4 h-4 mr-2" />
                          LaTeX Source
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="timeline">
              <Card>
                <CardHeader>
                  <CardTitle>Project Timeline Overview</CardTitle>
                  <CardDescription>Key phases and milestones from your research plan</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="grid md:grid-cols-4 gap-4">
                      <Card className="border-blue-200 bg-blue-50">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm text-blue-800">Phase 1</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-xs text-blue-600">
                            <div className="font-medium">Foundation</div>
                            <div>Weeks 1-4</div>
                            <div className="mt-2">
                              <div>• Project Setup</div>
                              <div>• Literature Review</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="border-green-200 bg-green-50">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm text-green-800">Phase 2</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-xs text-green-600">
                            <div className="font-medium">Development</div>
                            <div>Weeks 5-12</div>
                            <div className="mt-2">
                              <div>• System Design</div>
                              <div>• Implementation</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="border-orange-200 bg-orange-50">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm text-orange-800">Phase 3</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-xs text-orange-600">
                            <div className="font-medium">Evaluation</div>
                            <div>Weeks 13-16</div>
                            <div className="mt-2">
                              <div>• Data Collection</div>
                              <div>• Analysis</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="border-purple-200 bg-purple-50">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm text-purple-800">Phase 4</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-xs text-purple-600">
                            <div className="font-medium">Documentation</div>
                            <div>Weeks 17-20</div>
                            <div className="mt-2">
                              <div>• Thesis Writing</div>
                              <div>• Finalization</div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="text-center">
                      <Button asChild>
                        <Link href="/timeline">
                          <Calendar className="w-4 h-4 mr-2" />
                          View Interactive Timeline
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="tasks">
              <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Current Week Tasks</CardTitle>
                    <CardDescription>Week 12 of 20 - Implementation Phase 2</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <CheckSquare className="w-4 h-4 text-green-500" />
                        <span className="text-sm">Complete system implementation</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Clock className="w-4 h-4 text-blue-500" />
                        <span className="text-sm">Integrate ML algorithms</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Clock className="w-4 h-4 text-yellow-500" />
                        <span className="text-sm">Develop evaluation metrics</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className="text-sm">Prepare for user testing</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Upcoming Deadlines</CardTitle>
                    <CardDescription>Next 4 weeks</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Prototype demonstration</span>
                        <Badge variant="outline">Feb 15</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Recruit study participants</span>
                        <Badge variant="outline">Feb 20</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Begin user testing</span>
                        <Badge variant="outline">Feb 25</Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm">Supervisor meeting</span>
                        <Badge variant="outline">Mar 1</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="resources">
              <div className="grid lg:grid-cols-3 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Reading List</CardTitle>
                    <CardDescription>Key papers and resources</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <BookOpen className="w-4 h-4 text-green-500" />
                        <span className="text-sm">Machine Learning in Education Survey</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <BookOpen className="w-4 h-4 text-blue-500" />
                        <span className="text-sm">Adaptive Learning Technologies</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <BookOpen className="w-4 h-4 text-gray-500" />
                        <span className="text-sm">Predictive Analytics Meta-Analysis</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Tools & Software</CardTitle>
                    <CardDescription>Development and analysis tools</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div>• Python, TensorFlow, Scikit-learn</div>
                      <div>• R, SPSS, Jupyter Notebooks</div>
                      <div>• LaTeX, Overleaf, Grammarly</div>
                      <div>• Zotero, GitHub, Notion</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Support Services</CardTitle>
                    <CardDescription>Available university resources</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 text-sm">
                      <div>• Library research support</div>
                      <div>• Statistical consulting</div>
                      <div>• Writing center assistance</div>
                      <div>• IT support and training</div>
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
