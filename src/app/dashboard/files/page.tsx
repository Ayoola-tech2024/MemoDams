'use client';

import { useCallback, useEffect, useState } from 'react';
import { format } from 'date-fns';
import { Download, FileText, FolderLock, Trash2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { formatFileSize } from '@/lib/vault-crypto';

interface VaultFile {
  id: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
  download_url: string | null;
}

export default function VaultFilesPage() {
  const { toast } = useToast();
  const [files, setFiles] = useState<VaultFile[]>([]);
  const [totalBytes, setTotalBytes] = useState(0);
  const [storageReady, setStorageReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/files');
      if (res.ok) {
        const data = await res.json();
        setFiles(data.files || []);
        setTotalBytes(Number(data.totalBytes || 0));
        setStorageReady(Boolean(data.storageReady));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/files', { method: 'POST', body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          variant: 'destructive',
          title: 'Upload failed',
          description: data.error || 'Could not upload file.',
        });
        return;
      }
      toast({ title: 'File uploaded', description: `${file.name} stored privately in your vault.` });
      await loadFiles();
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/files/${id}`, { method: 'DELETE' });
    if (res.ok) {
      toast({ title: 'File deleted' });
      loadFiles();
    } else {
      toast({ variant: 'destructive', title: 'Delete failed' });
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Private Vault Files</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Stored in a private S3-compatible bucket via Neon Object Storage. Downloads use short-lived signed links.
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          Used: <span className="font-medium text-foreground">{formatFileSize(totalBytes)}</span>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg flex items-center gap-2">
            <UploadCloud className="h-4 w-4 text-primary" />
            Upload file
          </CardTitle>
          <CardDescription>
            Store receipts, PDFs, ID scans, or warranties (up to 10 MB per file).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <Input
              type="file"
              disabled={uploading || !storageReady}
              onChange={handleUpload}
              className="max-w-sm"
            />
            {uploading && <span className="text-xs text-muted-foreground">Uploading to Neon Object Storage...</span>}
            {!storageReady && (
              <span className="text-xs text-destructive">Object Storage env vars are not configured.</span>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-display text-lg">Your files</CardTitle>
          <CardDescription>Only signed-in owners can generate download URLs.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading files...</p>
          ) : files.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <FolderLock className="h-9 w-9 text-muted-foreground mb-2" />
              <p className="font-medium">No files stored yet</p>
              <p className="text-xs text-muted-foreground mt-1">Upload a PDF, image, or document above.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/70">
              {files.map((file) => (
                <div key={file.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="h-4 w-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{file.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.size_bytes)} / {format(new Date(file.created_at), 'PPp')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {file.download_url && (
                      <Button asChild variant="outline" size="sm">
                        <a href={file.download_url} target="_blank" rel="noopener noreferrer">
                          <Download className="h-3.5 w-3.5 mr-1.5" />
                          Download
                        </a>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(file.id)}
                      aria-label={`Delete ${file.file_name}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
