import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Briefcase, Sparkles } from 'lucide-react';

interface JobDescriptionInputProps {
  jobDescription: string;
  onJobDescriptionChange: (value: string) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  disabled?: boolean;
}

export const JobDescriptionInput = ({ 
  jobDescription, 
  onJobDescriptionChange, 
  onAnalyze, 
  isAnalyzing,
  disabled 
}: JobDescriptionInputProps) => {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Briefcase className="w-5 h-5" />
          Job Description
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Paste the job description you want to tailor your resume for:</label>
          <Textarea
            value={jobDescription}
            onChange={(e) => onJobDescriptionChange(e.target.value)}
            placeholder="Paste the complete job description here including requirements, responsibilities, and preferred qualifications..."
            className="min-h-[300px] resize-none"
            disabled={disabled}
          />
        </div>
        
        <Button 
          onClick={onAnalyze}
          disabled={isAnalyzing || !jobDescription.trim() || disabled}
          className="w-full bg-gradient-to-r from-primary to-primary-glow hover:shadow-lg transition-all duration-300"
        >
          <Sparkles className="w-4 h-4 mr-2" />
          {isAnalyzing ? 'Analyzing with AI...' : 'Analyze & Tailor Resume'}
        </Button>
        
        {jobDescription.trim() && (
          <div className="text-sm text-muted-foreground">
            Character count: {jobDescription.length}
          </div>
        )}
      </CardContent>
    </Card>
  );
};