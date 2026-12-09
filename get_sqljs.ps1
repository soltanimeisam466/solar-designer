# دانلود یک‌باره sql.js به پوشه vendor (بعد از آن برنامه کاملاً آفلاین است).
# نسخه ثابت است؛ اگر آدرس کار نکرد، نسخه را در این خط عوض کنید و نتیجه را گزارش دهید.
$v = "1.10.3"
$base = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/$v"
$dst = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) "vendor"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
foreach ($f in "sql-wasm.js","sql-wasm.wasm") {
  Invoke-WebRequest "$base/$f" -OutFile (Join-Path $dst $f)
  Write-Host "دریافت شد: $f"
}
