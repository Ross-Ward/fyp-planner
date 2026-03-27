# Plagiarism Detection and Academic Integrity System

## Overview

The FYP Planner includes a comprehensive plagiarism detection and academic integrity system that provides both free and premium service options. This system helps students ensure originality, improve writing quality, and maintain academic integrity throughout their Final Year Project.

## Features

### 1. Plagiarism Detection
- **Multiple Service Integration**: Supports both free (DiffChecker) and premium (Turnitin, Copyscape, Grammarly) plagiarism detection services
- **Originality Reports**: Detailed reports with similarity scores, source identification, and recommendations
- **Real-time Processing**: Asynchronous plagiarism checking with progress tracking
- **Match Analysis**: Detailed breakdown of matched content with source attribution

### 2. Grammar and Style Checking
- **Free Tier**: LanguageTool integration for basic grammar and style checking
- **Premium Tier**: Grammarly API integration for advanced writing assistance
- **Multi-language Support**: Support for multiple English variants and other languages
- **Readability Analysis**: Clarity and readability scoring with improvement suggestions

### 3. Citation Verification
- **Format Validation**: Verify citations against standard formats (APA, MLA, IEEE, Harvard)
- **Completeness Checking**: Ensure all required citation fields are present
- **Confidence Scoring**: AI-powered confidence assessment of citation accuracy
- **Improvement Suggestions**: Automated recommendations for citation improvements

### 4. Academic Integrity Reporting
- **Comprehensive Analysis**: Overall integrity scoring based on plagiarism, citation, and originality metrics
- **Risk Assessment**: Automated risk level classification (LOW, MEDIUM, HIGH, CRITICAL)
- **Historical Tracking**: Track integrity improvements over time
- **Actionable Recommendations**: Specific suggestions for improving academic integrity

### 5. Service Usage Management
- **Tiered Pricing**: Free and premium service tiers with different limits and features
- **Usage Monitoring**: Real-time tracking of service usage and costs
- **Cost Optimization**: Intelligent service selection to minimize costs while maximizing quality
- **Analytics Dashboard**: Comprehensive usage statistics and trends

## Architecture

### Service Layer
```
PlagiarismManager
├── DiffCheckerService (Free)
├── LanguageToolService (Free/Premium)
├── TurnitinService (Premium)
├── CopyscapeService (Premium)
└── GrammarlyService (Premium)
```

### Database Models
- **PlagiarismCheck**: Main plagiarism check records
- **OriginalityReport**: Detailed originality analysis results
- **PlagiarismMatch**: Individual content matches found
- **CitationVerification**: Citation validation results
- **WritingAssistance**: Grammar and style check results
- **ServiceUsage**: Usage tracking and billing
- **AcademicIntegrityReport**: Comprehensive integrity assessments

### API Endpoints
- `POST /api/plagiarism/check` - Initiate plagiarism check
- `GET /api/plagiarism/check` - Retrieve plagiarism results
- `POST /api/plagiarism/grammar` - Perform grammar check
- `POST /api/plagiarism/citations/verify` - Verify citation
- `POST /api/plagiarism/integrity-report` - Generate integrity report
- `GET /api/plagiarism/usage` - Get usage statistics

## Service Tiers

### Free Tier
- **Plagiarism Detection**: Basic similarity checking using DiffChecker
- **Grammar Checking**: LanguageTool integration with standard rules
- **Citation Verification**: Basic format and completeness validation
- **Usage Limits**: 10 plagiarism checks, 50 grammar checks per month
- **Content Limits**: 10,000 characters per check

### Premium Tier
- **Advanced Plagiarism Detection**: Turnitin, Copyscape, and Grammarly integration
- **Professional Grammar Checking**: Advanced style and clarity analysis
- **Enhanced Citation Verification**: AI-powered accuracy assessment
- **Higher Limits**: 1,000 plagiarism checks, 5,000 grammar checks per month
- **Extended Content**: 100,000 characters per check
- **Priority Processing**: Faster response times
- **Advanced Analytics**: Detailed usage insights and trends

## Implementation Details

### Free Service Implementation
The system provides complete functionality even with free services:

1. **DiffChecker Integration**: Uses text comparison algorithms to identify common phrases and potential similarities
2. **LanguageTool API**: Provides comprehensive grammar and style checking
3. **Local Processing**: Citation verification using rule-based validation
4. **Cost-Free Operation**: No API costs for basic functionality

### Premium Service Integration
Premium services enhance accuracy and provide professional-grade analysis:

1. **Turnitin API**: Industry-standard plagiarism detection with extensive database
2. **Copyscape API**: Web content plagiarism detection
3. **Grammarly API**: Advanced writing assistance with AI-powered suggestions
4. **Cost Management**: Intelligent usage optimization and budget controls

### Usage Monitoring
The system tracks all service usage for:
- **Billing**: Accurate cost calculation for premium services
- **Limits**: Enforcement of tier-based usage limits
- **Analytics**: Usage patterns and optimization opportunities
- **Reporting**: Institutional usage reports and compliance

## User Interface Components

### 1. PlagiarismChecker
- Content input and service selection
- Real-time progress tracking
- Detailed results display with recommendations

### 2. GrammarChecker
- Multi-language grammar and style checking
- Issue categorization and severity levels
- Improvement suggestions with confidence scores

### 3. CitationVerifier
- Citation format validation
- Completeness checking with field-by-field analysis
- Historical verification tracking

### 4. IntegrityReport
- Comprehensive academic integrity assessment
- Risk level visualization
- Historical progress tracking

### 5. UsageDashboard
- Service usage analytics with charts
- Cost tracking and budget management
- Tier comparison and upgrade options

### 6. SubmissionPlagiarismCheck
- Integrated plagiarism checking within submission workflow
- Quick status overview with detailed analysis options
- Multi-tab interface for different check types

## Integration Points

### Submission Workflow
The plagiarism detection system integrates seamlessly with the submission process:
1. **Pre-submission Checks**: Students can verify integrity before submitting
2. **Automatic Scanning**: Optional automatic plagiarism checking on submission
3. **Lecturer Review**: Instructors can access integrity reports for grading
4. **Revision Tracking**: Monitor improvements across submission versions

### Research Management
Integration with the citation and research management system:
1. **Citation Verification**: Validate references in research libraries
2. **Bibliography Checking**: Ensure proper formatting of reference lists
3. **Source Verification**: Cross-reference citations with plagiarism results

### Analytics Integration
Plagiarism data contributes to overall learning analytics:
1. **Progress Tracking**: Monitor writing improvement over time
2. **Risk Identification**: Early warning for academic integrity issues
3. **Institutional Reporting**: Aggregate integrity statistics for administrators

## Configuration

### Environment Variables
```env
# Free Services
LANGUAGETOOL_API_URL=https://api.languagetool.org/v2

# Premium Services (Optional)
TURNITIN_API_KEY=your_turnitin_key
COPYSCAPE_API_KEY=your_copyscape_key
GRAMMARLY_API_KEY=your_grammarly_key
LANGUAGETOOL_API_KEY=your_languagetool_premium_key

# Service Configuration
PLAGIARISM_DEFAULT_TIER=FREE
PLAGIARISM_ENABLE_PREMIUM=false
PLAGIARISM_MAX_CONTENT_LENGTH=10000
```

### Service Limits Configuration
Service limits can be configured per tier in the database:
```sql
INSERT INTO system_settings (key, value) VALUES 
('plagiarism_limits_free', '{"plagiarismChecks": 10, "grammarChecks": 50, "maxContentLength": 10000}'),
('plagiarism_limits_premium', '{"plagiarismChecks": 1000, "grammarChecks": 5000, "maxContentLength": 100000}');
```

## Security and Privacy

### Data Protection
- **Content Encryption**: All submitted content is encrypted in transit and at rest
- **Temporary Storage**: Content is only stored during processing and deleted afterward
- **Access Controls**: Role-based access to plagiarism results and reports
- **Audit Logging**: Comprehensive logging of all plagiarism checking activities

### Privacy Compliance
- **GDPR Compliance**: Right to deletion and data portability
- **FERPA Compliance**: Educational record protection
- **Institutional Policies**: Configurable retention and sharing policies

## Monitoring and Maintenance

### Health Checks
- **Service Availability**: Monitor external API availability
- **Response Times**: Track performance metrics
- **Error Rates**: Monitor and alert on service failures
- **Usage Patterns**: Analyze usage trends and capacity planning

### Cost Management
- **Budget Alerts**: Notifications when approaching spending limits
- **Usage Optimization**: Recommendations for cost-effective service usage
- **Tier Recommendations**: Suggest optimal tier based on usage patterns

## Future Enhancements

### Planned Features
1. **AI-Powered Paraphrasing**: Suggestions for improving originality
2. **Collaborative Checking**: Multi-user plagiarism verification
3. **Integration Expansion**: Additional plagiarism detection services
4. **Mobile Optimization**: Enhanced mobile interface for plagiarism checking
5. **Batch Processing**: Bulk plagiarism checking for multiple documents

### API Improvements
1. **Webhook Support**: Real-time notifications for completed checks
2. **Bulk Operations**: API endpoints for batch processing
3. **Advanced Filtering**: More granular control over plagiarism detection
4. **Custom Rules**: Institution-specific plagiarism detection rules

This comprehensive plagiarism detection system ensures that students can maintain academic integrity while providing institutions with the tools needed to support and monitor academic honesty throughout the Final Year Project process.