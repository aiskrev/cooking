# Картинката за Google Play (1024×500, без прозрачност) от знака и Arial.
. "$PSScriptRoot/common.ps1"
Add-Type -AssemblyName System.Drawing
$icon = [Drawing.Image]::FromFile("$App/assets/icon-foreground.png")
foreach ($x in @(@('bg', 'Модерна кухня', 'Рецепти стъпка по стъпка'), @('en', 'Modern Cuisine', 'Recipes, step by step'))) {
  $im = [Drawing.Bitmap]::new(1024, 500, [Drawing.Imaging.PixelFormat]::Format24bppRgb); $g = [Drawing.Graphics]::FromImage($im)
  $g.SmoothingMode = 'AntiAlias'; $g.TextRenderingHint = 'AntiAliasGridFit'; $g.InterpolationMode = 'HighQualityBicubic'
  $g.Clear([Drawing.Color]::FromArgb(21, 8, 9)); $g.DrawImage($icon, -60, -60, 620, 620)
  $g.DrawString($x[1], [Drawing.Font]::new('Arial', 66, 'Regular', 'Pixel'), [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#f6f1e9')), 440, 180)
  $g.DrawString($x[2], [Drawing.Font]::new('Arial', 34, 'Regular', 'Pixel'), [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#d9a77a')), 446, 274)
  $g.Dispose(); $im.Save("$Root/release/mobile/google/feature-graphic-$($x[0]).png", [Drawing.Imaging.ImageFormat]::Png); $im.Dispose()
}
$icon.Dispose()
