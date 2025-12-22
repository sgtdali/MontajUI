import React from 'react';
import { FileText } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';

type LogisticsReportsProps = {
  reportHtml: string | null;
  isGenerating: boolean;
  onGenerate: () => void;
};

const LogisticsReports: React.FC<LogisticsReportsProps> = ({
  reportHtml,
  isGenerating,
  onGenerate,
}) => (
  <div className="max-w-4xl mx-auto w-full">
    <div className="flex justify-between items-center mb-6">
      <h2 className="text-2xl font-bold text-slate-800">Shipment Manifest</h2>
      <Button
        onClick={onGenerate}
        disabled={isGenerating}
        className="bg-purple-600 hover:bg-purple-700 text-white shadow-md"
      >
        {isGenerating ? (
          <span className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></span>
        ) : <FileText className="w-5 h-5"/>}
        Generate Summary
      </Button>
    </div>

    {reportHtml ? (
      <Card className="prose prose-slate max-w-none">
        <CardContent className="p-8">
          <div dangerouslySetInnerHTML={{ __html: reportHtml }} />
        </CardContent>
      </Card>
    ) : (
      <Card className="border-dashed border-slate-300 text-center">
        <CardContent className="p-12">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-600">No Report Generated Yet</h3>
          <p className="text-slate-500 mt-2">Click the button above to create a shipment summary.</p>
        </CardContent>
      </Card>
    )}
  </div>
);

export default LogisticsReports;
