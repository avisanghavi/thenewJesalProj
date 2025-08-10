# Setting Up OpenAI API Key

## Important: Environment Variable Naming

For Vite to expose environment variables to the browser, they MUST be prefixed with `VITE_`.

## Steps:

1. **Create or edit your `.env` file** in the project root (not `.env.local` or `.env.example`)

2. **Add your OpenAI API key** with the correct prefix:
   ```
   VITE_OPENAI_API_KEY=sk-your-actual-api-key-here
   ```

3. **Restart the Vite development server** (Ctrl+C and run `npm run dev` again)
   - This is required for Vite to pick up the new environment variable

4. **Verify it's working** by checking the browser console:
   - You should see: `OpenAI API Key configured: Yes (sk-...)` 
   - If you see `OpenAI API Key configured: No`, the key is not being read

## Common Issues:

- **Wrong variable name**: Must be `VITE_OPENAI_API_KEY`, not `OPENAI_API_KEY`
- **Wrong file**: Must be `.env`, not `.env.local` or `.env.example`
- **Server not restarted**: Always restart Vite after changing `.env`
- **Invalid key format**: Make sure your key starts with `sk-`

## Testing:

1. Create some coded annotations in your PDF
2. Click "Generate AI Report"
3. Check the browser console for messages:
   - `Calling OpenAI API...` means it's using OpenAI
   - `No valid OpenAI API key found` means it's using the fallback

## Security Note:

Never commit your `.env` file to version control. It should already be in `.gitignore`. 