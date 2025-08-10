-- User profiles table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Update projects table to include owner
ALTER TABLE public.projects 
ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT false;

-- Project collaborators table
CREATE TABLE public.project_collaborators (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('viewer', 'editor', 'admin')) DEFAULT 'editor',
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(project_id, user_id)
);

-- Invitations table for pending invites
CREATE TABLE public.project_invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT CHECK (role IN ('viewer', 'editor', 'admin')) DEFAULT 'editor',
  invited_by UUID REFERENCES auth.users(id),
  invited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  accepted_at TIMESTAMP WITH TIME ZONE,
  token UUID DEFAULT gen_random_uuid() UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (NOW() + INTERVAL '7 days')
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_invitations ENABLE ROW LEVEL SECURITY;

-- Drop old anonymous policies
DROP POLICY IF EXISTS "Anyone can read projects" ON public.projects;
DROP POLICY IF EXISTS "Anyone can create projects" ON public.projects;
DROP POLICY IF EXISTS "Anyone can update projects" ON public.projects;
DROP POLICY IF EXISTS "Anyone can delete projects" ON public.projects;

-- Profiles policies
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Projects policies (owner and collaborators)
CREATE POLICY "Users can view their own projects" ON public.projects
  FOR SELECT USING (
    auth.uid() = owner_id 
    OR EXISTS (
      SELECT 1 FROM public.project_collaborators 
      WHERE project_id = projects.id 
      AND user_id = auth.uid()
    )
    OR is_public = true
  );

CREATE POLICY "Users can create projects" ON public.projects
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Project owners can update" ON public.projects
  FOR UPDATE USING (
    auth.uid() = owner_id 
    OR EXISTS (
      SELECT 1 FROM public.project_collaborators 
      WHERE project_id = projects.id 
      AND user_id = auth.uid() 
      AND role IN ('editor', 'admin')
    )
  );

CREATE POLICY "Project owners can delete" ON public.projects
  FOR DELETE USING (auth.uid() = owner_id);

-- Collaborators policies
CREATE POLICY "Project members can view collaborators" ON public.project_collaborators
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE id = project_collaborators.project_id 
      AND (owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.project_collaborators pc
        WHERE pc.project_id = projects.id 
        AND pc.user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Project owners/admins can manage collaborators" ON public.project_collaborators
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects 
      WHERE id = project_collaborators.project_id 
      AND (owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.project_collaborators pc
        WHERE pc.project_id = projects.id 
        AND pc.user_id = auth.uid()
        AND pc.role = 'admin'
      ))
    )
  );

-- Update transcripts, codes, and annotations policies
DROP POLICY IF EXISTS "Anyone can manage transcripts" ON public.transcripts;
CREATE POLICY "Project members can manage transcripts" ON public.transcripts
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = transcripts.project_id
      AND (p.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.project_collaborators pc
        WHERE pc.project_id = p.id 
        AND pc.user_id = auth.uid()
      ))
    )
  );

DROP POLICY IF EXISTS "Anyone can manage codes" ON public.codes;
CREATE POLICY "Project members can manage codes" ON public.codes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = codes.project_id
      AND (p.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.project_collaborators pc
        WHERE pc.project_id = p.id 
        AND pc.user_id = auth.uid()
      ))
    )
  );

DROP POLICY IF EXISTS "Anyone can manage annotations" ON public.annotations;
CREATE POLICY "Project members can manage annotations" ON public.annotations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.transcripts t
      JOIN public.projects p ON p.id = t.project_id
      WHERE t.id = annotations.transcript_id
      AND (p.owner_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.project_collaborators pc
        WHERE pc.project_id = p.id 
        AND pc.user_id = auth.uid()
      ))
    )
  );

-- Function to automatically create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable realtime for new tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_collaborators;
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_invitations; 