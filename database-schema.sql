-- QualAnalyzer Simplified Database Schema
-- Run this in your Supabase SQL Editor

-- Create projects table
CREATE TABLE projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

-- Create policy for public access (adjust as needed for auth)
-- For production, you should implement proper user authentication
-- and modify this policy to restrict access based on user_id
CREATE POLICY "Anyone can manage projects" ON projects
  FOR ALL USING (true);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to call the function before any UPDATE
CREATE TRIGGER projects_updated_at
  BEFORE UPDATE ON projects
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();

-- Create indexes for better performance
CREATE INDEX idx_projects_created_at ON projects(created_at DESC);
CREATE INDEX idx_projects_name ON projects(name);

-- Optional: Add some sample data for testing
-- INSERT INTO projects (name, description) VALUES 
--   ('Customer Interview Analysis', 'Analysis of customer feedback from Q3 interviews about product usability and feature requests.'),
--   ('Market Research Study', 'Qualitative analysis of market trends and competitor positioning in the SaaS space.'),
--   ('User Experience Research', 'In-depth analysis of user journey mapping and pain point identification.');

-- For production use with authentication, you would typically:
-- 1. Add a user_id column to the projects table
-- 2. Create a foreign key relationship to auth.users
-- 3. Update the RLS policy to filter by user_id
-- 
-- Example for authenticated version:
-- ALTER TABLE projects ADD COLUMN user_id UUID REFERENCES auth.users(id);
-- 
-- DROP POLICY "Anyone can manage projects" ON projects;
-- CREATE POLICY "Users can manage their own projects" ON projects
--   FOR ALL USING (auth.uid() = user_id); 