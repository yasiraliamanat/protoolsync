import React from 'react';
import {
  ArrowDownUp,
  Code2,
  Combine,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  ImageDown,
  Lock,
  Maximize2,
  Presentation,
  RefreshCw,
  RotateCw,
  Scissors,
  Trash2,
  Unlock,
} from 'lucide-react';
import type { ToolId } from '../data/tools';

interface ToolIconProps {
  toolId: ToolId;
  className?: string;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ toolId, className = 'w-5 h-5' }) => {
  switch (toolId) {
    case 'word-to-pdf':
    case 'pdf-to-word':
    case 'text-to-pdf':
    case 'pdf-to-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'excel-to-pdf':
    case 'pdf-to-excel':
      return <FileSpreadsheet className={className} aria-hidden="true" />;
    case 'powerpoint-to-pdf':
    case 'pdf-to-powerpoint':
      return <Presentation className={className} aria-hidden="true" />;
    case 'jpg-to-pdf':
    case 'png-to-pdf':
    case 'webp-to-pdf':
    case 'pdf-to-jpg':
    case 'pdf-to-png':
      return <FileImage className={className} aria-hidden="true" />;
    case 'html-to-pdf':
      return <Code2 className={className} aria-hidden="true" />;
    case 'merge-pdf':
      return <Combine className={className} aria-hidden="true" />;
    case 'split-pdf':
      return <Scissors className={className} aria-hidden="true" />;
    case 'compress-pdf':
      return <FileArchive className={className} aria-hidden="true" />;
    case 'rotate-pdf':
      return <RotateCw className={className} aria-hidden="true" />;
    case 'delete-pages':
      return <Trash2 className={className} aria-hidden="true" />;
    case 'unlock-pdf':
      return <Unlock className={className} aria-hidden="true" />;
    case 'protect-pdf':
      return <Lock className={className} aria-hidden="true" />;
    case 'compress-image':
      return <ImageDown className={className} aria-hidden="true" />;
    case 'resize-image':
      return <Maximize2 className={className} aria-hidden="true" />;
    case 'png-to-jpg':
      return <RefreshCw className={className} aria-hidden="true" />;
    case 'jpg-to-png':
      return <ArrowDownUp className={className} aria-hidden="true" />;
  }
};
