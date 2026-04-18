# Lessons Learned — Conductor Project

## 2026-04-18

### 1. Browser Agent Rule
- **Хэрэглэгчийн зөвшөөрөлгүйгээр browser subagent ажиллуулахгүй**
- Зөвхөн хэрэглэгчээс асууж, зөвшөөрөл авсны дараа л ажиллуулах

### 2. Next.js Hydration Mismatch
- Browser extension-ууд (LanguageTool гэх мэт) HTML дээр `data-lt-installed` зэрэг attribute нэмэх нь SSR hydration mismatch үүсгэнэ
- **Шийдэл:** `<html suppressHydrationWarning>` болон `<body suppressHydrationWarning>` нэмэх

### 3. shadcn/ui v4 + Tailwind v4
- `shadcn@latest init -d` хэрэглэх (v4 автоматаар `--base-color` flag-ийг дэмждэггүй)
- TooltipProvider-д `delayDuration` prop байхгүй (v4 өөрчлөлт)

### 4. Postgres-гүй MVP
- Postgres/Docker шаардлагатай нь эхний MVP-д нэмэлт бэрхшээл үүсгэнэ
- In-memory store-тэй ажиллах нь хөгжүүлэлтийн speed-ийг ихээхэн нэмэгдүүлнэ
- Дараа нь Postgres нэмэх боломж бүрэн хадгалагдсан (store abstraction тусад нь)

### 5. Agent CLI paths
- macOS дээр `claude`, `codex`, `gemini` командууд PATH-д бүртгэгдсэн эсэхийг шалгах
- `child_process.spawn`-д ENV.PATH-ийг тодорхой тохируулах хэрэгтэй:
  `/opt/homebrew/bin:$HOME/.local/bin:$PATH`
