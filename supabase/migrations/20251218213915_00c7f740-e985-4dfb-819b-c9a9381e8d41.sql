-- Drop the overly permissive public profiles policy
DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;

-- Create a more restrictive policy - users can only view their own profile
-- For seller-related data, we'll use the sellers table which is intentionally public
CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (auth.uid() = id);

-- Allow service role to read all profiles (for backend operations)
-- This is already handled by the service role key bypassing RLS