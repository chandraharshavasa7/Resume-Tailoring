"use client"

import { useState } from "react"
import { useToast } from "@/hooks/use-toast"
import { ResumeUploader } from "@/components/ResumeUploader"
import { JobDescriptionInput } from "@/components/JobDescriptionInput"
import { AnalysisResults } from "@/components/AnalysisResults"
import { ResumeComparison } from "@/components/ResumeComparison"
import { llmService } from "@/services/LLMService"
import { ResumeProcessor } from "@/services/ResumeProcessor"
import { Bot, Sparkles, FileText } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { APIKeyManager } from "@/components/APIKeyManager" // Import APIKeyManager

interface AnalysisResult {
  extractedSkills: string[]
  suggestedProjects: Array<{
    title: string
    category: string
    description: string[]
    tools: string[]
  }>
  relevantCoursework: string[]
  matchingKeywords: string[]
}

const Index = () => {
  const [resumeText, setResumeText] = useState("")
  const [jobDescription, setJobDescription] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult | null>(null)
  const [tailoredResume, setTailoredResume] = useState("")
  const [changes, setChanges] = useState<any>(null)
  const { toast } = useToast()

  const handleAnalyze = async () => {
    if (!resumeText.trim() || !jobDescription.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide both your resume and the job description.",
        variant: "destructive",
      })
      return
    }

    if (!llmService.hasValidApiKeys()) {
      toast({
        title: "API Keys Required",
        description: "Please configure at least one Groq API key in the Setup tab before analyzing your resume.",
        variant: "destructive",
      })
      return
    }

    setIsAnalyzing(true)
    try {
      console.log("Starting AI analysis...")
      const results = await llmService.analyzeJobDescription(jobDescription, resumeText)
      setAnalysisResults(results)

      // Process the resume with the analysis results
      const { tailoredResume: newTailoredResume, changes: resumeChanges } = ResumeProcessor.tailorResume(
        resumeText,
        results,
      )

      setTailoredResume(newTailoredResume)
      setChanges(resumeChanges)

      toast({
        title: "Analysis Complete!",
        description: "Your resume has been successfully tailored to the job description.",
      })
    } catch (error) {
      console.error("Analysis error:", error)
      toast({
        title: "Analysis Failed",
        description:
          error.message ||
          "Please check your API keys and try again. Make sure you have at least one valid API key configured.",
        variant: "destructive",
      })
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/30">
      {/* Header */}
      <div className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Bot className="w-8 h-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">AI Resume Tailor</h1>
                <p className="text-sm text-muted-foreground">
                  Automatically optimize your resume for any job description
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <Tabs defaultValue="setup" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="setup" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Setup
            </TabsTrigger>
            <TabsTrigger value="analysis" className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              Analysis
            </TabsTrigger>
            <TabsTrigger value="results" className="flex items-center gap-2">
              <Bot className="w-4 h-4" />
              Results
            </TabsTrigger>
          </TabsList>

          <TabsContent value="setup" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-6">
                <ResumeUploader resumeText={resumeText} onResumeLoaded={setResumeText} />
                <JobDescriptionInput
                  jobDescription={jobDescription}
                  onJobDescriptionChange={setJobDescription}
                  onAnalyze={handleAnalyze}
                  isAnalyzing={isAnalyzing}
                />
              </div>
              <div className="space-y-6">
                <APIKeyManager />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="analysis" className="space-y-6">
            <AnalysisResults results={analysisResults} isLoading={isAnalyzing} />
          </TabsContent>

          <TabsContent value="results" className="space-y-6">
            {tailoredResume && changes ? (
              <ResumeComparison originalResume={resumeText} tailoredResume={tailoredResume} changes={changes} />
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                Complete the analysis to see your tailored resume results
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default Index
