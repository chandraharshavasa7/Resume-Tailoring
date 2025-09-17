import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, Eye, FileText, Diff } from 'lucide-react';

interface ResumeComparisonProps {
  originalResume: string;
  tailoredResume: string;
  changes: {
    addedSkills: string[];
    replacedProjects: Array<{
      original: string;
      new: string;
    }>;
    addedCoursework: string[];
  };
}

export const ResumeComparison = ({ originalResume, tailoredResume, changes }: ResumeComparisonProps) => {
  const handleDownload = () => {
    const blob = new Blob([tailoredResume], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tailored-resume.tex';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePreview = () => {
    const newWindow = window.open();
    if (newWindow) {
      newWindow.document.write(`
        <html>
          <head>
            <title>Tailored Resume Preview</title>
            <style>
              body { font-family: monospace; white-space: pre-wrap; padding: 20px; }
            </style>
          </head>
          <body>${tailoredResume}</body>
        </html>
      `);
      newWindow.document.close();
    }
  };

  return (
    <div className="space-y-4">
      {/* Changes Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Diff className="w-5 h-5" />
            Changes Summary
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {changes.addedSkills.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2">Added Skills ({changes.addedSkills.length})</h4>
              <div className="flex flex-wrap gap-2">
                {changes.addedSkills.map((skill, index) => (
                  <Badge key={index} variant="secondary" className="bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-700">
                    + {skill}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {changes.replacedProjects.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2">Projects Replaced ({changes.replacedProjects.length})</h4>
              <div className="space-y-2">
                {changes.replacedProjects.map((project, index) => (
                  <div key={index} className="text-sm p-3 bg-muted/50 rounded-lg border">
                    <div className="text-red-600 dark:text-red-400 font-medium">- {project.original}</div>
                    <div className="text-green-600 dark:text-green-400 font-medium">+ {project.new}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {changes.addedCoursework.length > 0 && (
            <div>
              <h4 className="font-semibold mb-2">Added Coursework ({changes.addedCoursework.length})</h4>
              <div className="flex flex-wrap gap-2">
                {changes.addedCoursework.map((course, index) => (
                  <Badge key={index} variant="secondary" className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700">
                    + {course}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resume Comparison */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Resume Comparison
            </div>
            <div className="flex gap-2">
              <Button onClick={handlePreview} variant="outline" size="sm">
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
              <Button onClick={handleDownload} size="sm">
                <Download className="w-4 h-4 mr-2" />
                Download LaTeX
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="tailored">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="original">Original Resume</TabsTrigger>
              <TabsTrigger value="tailored">Tailored Resume</TabsTrigger>
            </TabsList>
            <TabsContent value="original">
              <div className="bg-muted/50 p-4 rounded-lg">
                <pre className="text-sm overflow-auto max-h-96 whitespace-pre-wrap">
                  {originalResume}
                </pre>
              </div>
            </TabsContent>
            <TabsContent value="tailored">
              <div className="bg-primary/5 p-4 rounded-lg">
                <pre className="text-sm overflow-auto max-h-96 whitespace-pre-wrap">
                  {tailoredResume}
                </pre>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};