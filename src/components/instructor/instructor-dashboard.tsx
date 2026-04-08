'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { DEFAULT_SCENARIO } from '@/lib/config/defaults';
import { toast } from 'sonner';

interface Course {
  id: string;
  title: string;
  description: string;
  invite_code: string;
  is_active: boolean;
  created_at: string;
  scenarios: { name: string; description: string } | null;
}

interface InstructorDashboardProps {
  courses: Course[];
  userId: string;
}

export function InstructorDashboard({ courses, userId }: InstructorDashboardProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);

    try {
      // Create default scenario
      const { data: scenario, error: scenError } = await supabase
        .from('scenarios')
        .insert({
          name: DEFAULT_SCENARIO.meta.name,
          description: DEFAULT_SCENARIO.meta.description,
          config: DEFAULT_SCENARIO,
          created_by: userId,
          is_template: false,
          version: 1,
        })
        .select()
        .single();

      if (scenError) {
        console.error('Scenario creation failed:', scenError);
        throw scenError;
      }

      // Create course
      const { data: course, error: courseError } = await supabase
        .from('courses')
        .insert({
          instructor_id: userId,
          scenario_id: scenario.id,
          title: title.trim(),
          description: description.trim(),
        })
        .select()
        .single();

      if (courseError) {
        console.error('Course creation failed:', courseError);
        throw courseError;
      }

      toast.success(`Course "${course.title}" created! Invite code: ${course.invite_code}`);
      setOpen(false);
      setTitle('');
      setDescription('');
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : JSON.stringify(err);
      toast.error(`Failed to create course: ${msg}`);
      console.error('Full error:', err);
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Courses</h1>
          <p className="text-zinc-400 mt-1">Manage your simulation courses</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button>Create Course</Button>} />
          <DialogContent className="bg-zinc-900 border-zinc-800">
            <form onSubmit={handleCreateCourse}>
              <DialogHeader>
                <DialogTitle className="text-zinc-100">New Course</DialogTitle>
                <DialogDescription className="text-zinc-400">
                  Create a new simulation course. Students will join using an invite code.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label className="text-zinc-300">Course Title</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Entrepreneurship 101 — Spring 2026"
                    required
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-zinc-300">Description (optional)</Label>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Brief description of the course..."
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                  />
                </div>
                <p className="text-xs text-zinc-500">
                  A default Fast Fashion scenario will be created. You can customize it from the course settings.
                </p>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Course'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {courses.length === 0 ? (
        <Card className="border-zinc-800 bg-zinc-900/50 border-dashed">
          <CardContent className="py-12 text-center">
            <p className="text-zinc-500">No courses yet. Create one to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <Card
              key={course.id}
              className="border-zinc-800 bg-zinc-900 hover:border-zinc-700 transition-colors cursor-pointer"
              onClick={() => router.push(`/instructor/courses/${course.id}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg text-zinc-100">{course.title}</CardTitle>
                    <CardDescription className="text-zinc-400">
                      {course.scenarios?.name || 'Custom scenario'}
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className={course.is_active
                      ? 'bg-green-900/50 text-green-300 border-green-800'
                      : 'bg-zinc-800 text-zinc-500 border-zinc-700'
                    }
                  >
                    {course.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-500">
                    Invite Code: <span className="font-mono text-zinc-300">{course.invite_code}</span>
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-zinc-400 hover:text-zinc-100"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigator.clipboard.writeText(course.invite_code);
                      toast.success('Invite code copied!');
                    }}
                  >
                    Copy
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
