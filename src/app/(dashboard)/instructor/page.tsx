import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { InstructorDashboard } from '@/components/instructor/instructor-dashboard';

export default async function InstructorPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: courses } = await supabase
    .from('courses')
    .select('*, scenarios(name, description)')
    .eq('instructor_id', user.id)
    .order('created_at', { ascending: false });

  return <InstructorDashboard courses={courses || []} userId={user.id} />;
}
