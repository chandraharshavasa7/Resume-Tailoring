import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle, Plus, BookOpen, Code, Briefcase } from 'lucide-react';

interface AnalysisResult {
  extractedSkills: string[];
  suggestedProjects: Array<{
    title: string;
    category: string;
    description: string[];
    tools: string[];
  }>;
  relevantCoursework: string[];
  matchingKeywords: string[];
}

interface AnalysisResultsProps {
  results: AnalysisResult | null;
  isLoading: boolean;
}

export const AnalysisResults = ({ results, isLoading }: AnalysisResultsProps) => {
  if (isLoading) {
    return (
      <Card className="w-full">
        <CardContent className="p-8">
          <div className="flex items-center justify-center space-x-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="text-muted-foreground">Analyzing job description with AI...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card className="w-full">
        <CardContent className="p-8 text-center text-muted-foreground">
          Upload your resume and paste a job description to see AI analysis results
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Skills Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Skills to Add ({results.extractedSkills.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {results.extractedSkills.map((skill, index) => (
              <Badge key={index} variant="secondary" className="bg-primary/10 text-primary">
                {skill}
              </Badge>
            ))}
          </div>
          {results.extractedSkills.length === 0 && (
            <p className="text-muted-foreground text-sm">No new skills to add - your resume already covers the requirements!</p>
          )}
        </CardContent>
      </Card>

      {/* Projects */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Briefcase className="w-5 h-5" />
            Suggested Projects ({results.suggestedProjects.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {results.suggestedProjects.map((project, index) => (
            <div key={index} className="space-y-3">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold">{project.title}</h4>
                <Badge variant="outline">{project.category}</Badge>
              </div>
              <ul className="space-y-1 ml-4">
                {project.description.map((desc, descIndex) => (
                  <li key={descIndex} className="text-sm text-muted-foreground flex items-start gap-2">
                    <CheckCircle className="w-3 h-3 mt-1 flex-shrink-0 text-primary" />
                    {desc}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-1">
                {project.tools.map((tool, toolIndex) => (
                  <Badge key={toolIndex} variant="secondary" className="text-xs">
                    {tool}
                  </Badge>
                ))}
              </div>
              {index < results.suggestedProjects.length - 1 && <Separator />}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Coursework */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            Relevant Coursework ({results.relevantCoursework.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {results.relevantCoursework.map((course, index) => (
              <div key={index} className="text-sm bg-muted/50 p-2 rounded">
                {course}
              </div>
            ))}
          </div>
          {results.relevantCoursework.length === 0 && (
            <p className="text-muted-foreground text-sm">Your current coursework is well-aligned with the job requirements!</p>
          )}
        </CardContent>
      </Card>

      {/* Keywords */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code className="w-5 h-5" />
            Key Terms from Job Description ({results.matchingKeywords.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {results.matchingKeywords.map((keyword, index) => (
              <Badge key={index} variant="outline">
                {keyword}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};