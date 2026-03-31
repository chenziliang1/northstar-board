# Deployment and Submission Checklist

## GitHub

1. Create a new GitHub repository.
2. From the workspace root, run:

```bash
git add .
git commit -m "Build Northstar Board assessment project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

3. Copy the final repository URL.

## Vercel

1. Import the GitHub repository into Vercel.
2. Set the Root Directory to `app`.
3. Confirm the build settings:
   - Framework preset: `Vite`
   - Build command: `npm run build`
   - Output directory: `dist`
4. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
5. Deploy and copy the production URL.

## Netlify alternative

If you prefer Netlify, use the `app` directory as the base directory. The included [`netlify.toml`](../netlify.toml) already points to the correct build and publish settings.

## Final document

1. Open [`assessment-deliverable.md`](./assessment-deliverable.md)
2. Replace:
   - `ADD_DEPLOYED_URL_HERE`
   - `ADD_REPOSITORY_URL_HERE`
   - `firstname_lastname_task_manager_assessment`
3. Run:

```powershell
.\docs\export-deliverable.ps1
```

4. Upload the generated `.docx` or print the generated `.html` to PDF.

## Final checks

- The deployed app opens successfully
- The board shows `Supabase live mode`
- You can create a task and still see it after refresh
- Anonymous sign-in is enabled in Supabase
- The final document contains both the live URL and GitHub URL
