import { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Upload, FileText, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ResumeUploaderProps {
  onResumeLoaded: (resumeText: string) => void;
  resumeText: string;
}

export const ResumeUploader = ({ onResumeLoaded, resumeText }: ResumeUploaderProps) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    setIsProcessing(true);
    try {
      const text = await file.text();
      onResumeLoaded(text);
      toast({
        title: "Resume loaded successfully",
        description: "Your resume has been processed and is ready for tailoring.",
      });
    } catch (error) {
      toast({
        title: "Error loading resume",
        description: "Please check your file and try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  }, [onResumeLoaded, toast]);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  }, [handleFileUpload]);

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Resume Input
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!resumeText ? (
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-all ${
              isDragOver 
                ? 'border-primary bg-primary/5' 
                : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Upload Your Resume</h3>
            <p className="text-muted-foreground mb-4">
              Drag and drop your LaTeX resume file or paste the content below
            </p>
            <div className="space-y-2">
              <Button variant="outline" asChild disabled={isProcessing}>
                <label>
                  <input
                    type="file"
                    className="hidden"
                    accept=".tex,.txt"
                    onChange={handleFileSelect}
                  />
                  {isProcessing ? 'Processing...' : 'Choose File'}
                </label>
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-4 bg-primary/5 rounded-lg">
            <CheckCircle className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium">Resume loaded successfully</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => onResumeLoaded('')}
              className="ml-auto"
            >
              Clear
            </Button>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium">Or paste your resume LaTeX code:</label>
          <Textarea
            value={resumeText}
            onChange={(e) => onResumeLoaded(e.target.value)}
            placeholder="Paste your LaTeX resume code here..."
            className="min-h-[200px] font-mono text-sm"
          />
        </div>
      </CardContent>
    </Card>
  );
};