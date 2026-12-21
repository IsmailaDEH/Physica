import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import tailwind from '@tailwindcss/vite'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  integrations: [mdx()],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    shikiConfig: { theme: 'github-dark' },
  },
  vite: { plugins: [tailwind()] },
  build: { inlineStylesheets: 'never' },
})
