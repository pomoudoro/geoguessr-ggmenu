param(
  [switch]$Verificar,
  [switch]$Atalhos,
  [switch]$Extensao,
  [switch]$SemPausa,
  [switch]$Help
)

$ErrorActionPreference = 'Stop'
$Raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

function Write-Ok([string]$msg) { Write-Host "[ok] $msg" -ForegroundColor Green }
function Write-Aviso([string]$msg) { Write-Host "[aviso] $msg" -ForegroundColor Yellow }
function Write-Erro([string]$msg) { Write-Host "[erro] $msg" -ForegroundColor Red }

function Get-SteamDir {
  $cands = New-Object System.Collections.ArrayList
  foreach ($reg in @(
    @{ Path = 'HKCU:\Software\Valve\Steam'; Prop = 'SteamPath' },
    @{ Path = 'HKLM:\SOFTWARE\WOW6432Node\Valve\Steam'; Prop = 'InstallPath' },
    @{ Path = 'HKLM:\SOFTWARE\Valve\Steam'; Prop = 'InstallPath' }
  )) {
    try {
      $p = Get-ItemProperty -Path $reg.Path -ErrorAction SilentlyContinue
      if ($p) {
        $prop = $p.PSObject.Properties[$reg.Prop]
        if ($prop -and -not [string]::IsNullOrWhiteSpace([string]$prop.Value)) { [void]$cands.Add([string]$prop.Value) }
      }
    } catch {}
  }
  $pf86 = [string]${env:ProgramFiles(x86)}
  $pf = [string]$env:ProgramFiles
  if ($pf86) { [void]$cands.Add((Join-Path $pf86 'Steam')) }
  if ($pf) { [void]$cands.Add((Join-Path $pf 'Steam')) }
  foreach ($c in $cands) {
    try { if ($c -and (Test-Path (Join-Path $c 'steam.exe'))) { return (Resolve-Path $c).Path } } catch {}
  }
  foreach ($c in $cands) {
    try { if ($c -and (Test-Path $c)) { return $c } } catch {}
  }
  return ''
}

function Get-SteamLibraries([string]$steamDir) {
  $libs = New-Object System.Collections.ArrayList
  if ([string]::IsNullOrWhiteSpace($steamDir)) { return @() }
  [void]$libs.Add($steamDir)
  $vf = Join-Path $steamDir 'steamapps\libraryfolders.vdf'
  if (Test-Path $vf) {
    try {
      $txt = Get-Content $vf -Raw -Encoding UTF8
      foreach ($m in [regex]::Matches($txt, '"path"\s+"([^"]+)"')) {
        $p = $m.Groups[1].Value -replace '\\\\', '\'
        if ($p -and -not $libs.Contains($p)) { [void]$libs.Add($p) }
      }
      foreach ($m in [regex]::Matches($txt, '"\d+"\s+"([A-Za-z]:\\\\[^"]+)"')) {
        $p = $m.Groups[1].Value -replace '\\\\', '\'
        if ($p -and -not $libs.Contains($p)) { [void]$libs.Add($p) }
      }
    } catch {}
  }
  return @($libs)
}

function Find-GeoGuessrExe([string]$steamDir) {
  foreach ($lib in @(Get-SteamLibraries $steamDir)) {
    if ([string]::IsNullOrWhiteSpace($lib)) { continue }
    $exe = Join-Path $lib 'steamapps\common\GeoGuessr Duels\GeoGuessr.exe'
    if (Test-Path $exe) { return $exe }
  }
  return ''
}

if ($Help) {
  Write-Host 'Uso: instalar.ps1 [-Verificar] [-Atalhos] [-Extensao] [-SemPausa]'
  Write-Host '  -Verificar  valida ambiente e arquivos sem pausa e sem abrir nada'
  Write-Host '  -Atalhos    cria atalhos na Area de Trabalho (Legit, Auto-pin, Autoplay, Autoplay legit e Extensao)'
  Write-Host '  -Extensao   helper da extensao: valida hashes, abre extension\dist, copia o caminho e abre o navegador (digite a pagina de extensoes)'
  Write-Host '  -SemPausa   nao aguarda Enter ao final'
  exit 0
}

$falhas = New-Object System.Collections.ArrayList

Write-Host 'GeoGuessr Menu 1.4.0 - instalador / verificador'
Write-Host "Pasta: $Raiz"
Write-Host ''

# 1. Node.js >= 24 (prefere o node\node.exe embutido no pacote)
$nodeExe = $null
$nodeEmbutido = Join-Path $Raiz 'node\node.exe'
if (Test-Path $nodeEmbutido) {
  $nodeExe = $nodeEmbutido
  $origemNode = 'embutido'
} else {
  $cmdNode = Get-Command node -ErrorAction SilentlyContinue
  if ($cmdNode) { $nodeExe = $cmdNode.Source; $origemNode = 'PATH' }
}
if (-not $nodeExe) {
  [void]$falhas.Add('Node.js nao encontrado (nem embutido em node\node.exe nem no PATH; requer Node.js >= 24)')
} else {
  $nv = (& $nodeExe -v 2>$null)
  if ("$nv" -match '^v(\d+)\.') {
    $major = [int]$Matches[1]
    if ($major -ge 24) { Write-Ok "Node.js $nv ($origemNode)" } else { [void]$falhas.Add("Node.js $nv ($origemNode) e anterior ao 24") }
  } else {
    [void]$falhas.Add("nao foi possivel ler a versao do Node.js ($nv)")
  }
}

# 1b. Autodeteccao de Steam e do jogo (informativo; nao falha se ausente)
$steamDir = Get-SteamDir
if ($steamDir) {
  $steamAberto = @(Get-Process steam -ErrorAction SilentlyContinue).Count -gt 0
  Write-Ok "Steam detectado: $steamDir (processo: $(if ($steamAberto) { 'aberto' } else { 'fechado' }))"
} else {
  Write-Aviso 'Steam nao detectado nos caminhos padrao; o iniciador procura em registry/libraryfolders.vdf e aceita -Jogo <exe>'
}
$jogoDetectado = Find-GeoGuessrExe $steamDir
if ($jogoDetectado) {
  Write-Ok "GeoGuessr Duels detectado: $jogoDetectado"
} else {
  Write-Aviso 'GeoGuessr Duels nao detectado automaticamente; informe com iniciar-steam.bat -Jogo "<caminho>\GeoGuessr.exe"'
}

# 2. Arquivos essenciais
$essenciais = @(
  'dist\core\core.js',
  'dist\core\autoplay.js',
  'dist\core\tela.js',
  'dist\host\node-cdp\cli.js',
  'extension\dist\manifest.json',
  'extension\dist\core.js',
  'extension\dist\build-manifest.json',
  'data\selectors.json',
  'iniciar-steam.bat',
  'iniciar-steam-autopin.bat',
  'iniciar-steam-auto.bat',
  'iniciar-steam-auto-legit.bat',
  'iniciar-steam-team.bat',
  'iniciar-steam-daily.bat',
  'iniciar-steam-nomove.bat',
  'iniciar-steam-nmpz.bat',
  'README.md'
)
foreach ($rel in $essenciais) {
  if (Test-Path (Join-Path $Raiz $rel)) { Write-Ok "arquivo $rel" } else { [void]$falhas.Add("arquivo ausente: $rel") }
}

# 3. Host CLI responde --help
$cli = Join-Path $Raiz 'dist\host\node-cdp\cli.js'
if ((Test-Path $cli) -and $nodeExe) {
  $saida = @(& $nodeExe $cli --help 2>&1)
  if ($LASTEXITCODE -eq 0 -and (($saida -join "`n") -match '--autoplay')) {
    Write-Ok 'host CLI: --help ok'
  } else {
    [void]$falhas.Add("host CLI nao respondeu --help (codigo $LASTEXITCODE)")
  }
}

# 4. Integridade da extensao MV3 (hashes de extension\dist\build-manifest.json)
$bmPath = Join-Path $Raiz 'extension\dist\build-manifest.json'
if (Test-Path $bmPath) {
  try {
    $bm = Get-Content $bmPath -Raw -Encoding UTF8 | ConvertFrom-Json
    $okExt = $true
    $conferidos = 0
    foreach ($prop in $bm.arquivos.PSObject.Properties) {
      $nome = $prop.Name
      $esperado = [string]$prop.Value.sha256
      $bytes = [int64]$prop.Value.bytes
      $fp = Join-Path $Raiz ('extension\dist\' + $nome)
      if (-not (Test-Path $fp)) { [void]$falhas.Add("extensao: arquivo ausente $nome"); $okExt = $false; continue }
      $h = (Get-FileHash $fp -Algorithm SHA256).Hash
      $tam = (Get-Item $fp).Length
      if ($h -ne $esperado -or $tam -ne $bytes) {
        [void]$falhas.Add("extensao: hash/bytes divergentes em $nome")
        $okExt = $false
      }
      $conferidos++
    }
    if ($okExt) { Write-Ok "extensao MV3: build-manifest confere ($conferidos arquivos)" }
  } catch {
    [void]$falhas.Add("falha ao validar build-manifest.json: $($_.Exception.Message)")
  }
}

# 5. Varredura keyless basica (sem API keys embutidas)
$padraoChave = 'AIza[0-9A-Za-z_\-]{20,}'
$prefixoRaiz = $Raiz.TrimEnd('\') + '\'
$arquivosScan = @(Get-ChildItem $Raiz -Recurse -File -ErrorAction SilentlyContinue | Where-Object {
  if ($_.Extension -notin '.js', '.json', '.ts') { return $false }
  if ($_.FullName.StartsWith($prefixoRaiz, [System.StringComparison]::OrdinalIgnoreCase)) {
    $rel = $_.FullName.Substring($prefixoRaiz.Length)
    if ($rel -match '^(node_modules|evidence|release|dist-test)\\') { return $false }
  }
  return $true
})
$hits = @($arquivosScan | Select-String -Pattern $padraoChave -List -ErrorAction SilentlyContinue)
if ($hits.Count -eq 0) {
  Write-Ok "varredura keyless: nenhuma API key (AIza...) em $($arquivosScan.Count) arquivos js/json/ts"
} else {
  $lista = @($hits | ForEach-Object { $_.Path -replace [regex]::Escape($Raiz + '\'), '' }) -join ', '
  [void]$falhas.Add("possivel API key encontrada em: $lista")
}

# 6. Atalhos opcionais na Area de Trabalho
if ($Atalhos) {
  try {
    $ws = New-Object -ComObject WScript.Shell
    $desktop = [Environment]::GetFolderPath('Desktop')
    $s1 = $ws.CreateShortcut((Join-Path $desktop 'GeoGuessr Menu (Steam).lnk'))
    $s1.TargetPath = Join-Path $Raiz 'iniciar-steam.bat'
    $s1.WorkingDirectory = $Raiz
    $s1.IconLocation = "$env:SystemRoot\System32\shell32.dll,13"
    $s1.Description = 'GeoGuessr Menu - iniciar Duels com overlay e HUD (perfil Legit)'
    $s1.Save()
    Write-Ok "atalho criado: $(Join-Path $desktop 'GeoGuessr Menu (Steam).lnk')"

    $s2 = $ws.CreateShortcut((Join-Path $desktop 'GeoGuessr Menu (Auto-pin).lnk'))
    $s2.TargetPath = Join-Path $Raiz 'iniciar-steam-autopin.bat'
    $s2.WorkingDirectory = $Raiz
    $s2.IconLocation = "$env:SystemRoot\System32\shell32.dll,137"
    $s2.Description = 'GeoGuessr Menu - iniciar Duels com auto-pin + GUESS + humanizer'
    $s2.Save()
    Write-Ok "atalho criado: $(Join-Path $desktop 'GeoGuessr Menu (Auto-pin).lnk')"

    $s3 = $ws.CreateShortcut((Join-Path $desktop 'GeoGuessr Menu (Autoplay).lnk'))
    $s3.TargetPath = Join-Path $Raiz 'iniciar-steam-auto.bat'
    $s3.WorkingDirectory = $Raiz
    $s3.IconLocation = "$env:SystemRoot\System32\shell32.dll,137"
    $s3.Description = 'GeoGuessr Menu - iniciar Duels com autoplay Quickplay'
    $s3.Save()
    Write-Ok "atalho criado: $(Join-Path $desktop 'GeoGuessr Menu (Autoplay).lnk')"

    $s3b = $ws.CreateShortcut((Join-Path $desktop 'GeoGuessr Menu (Autoplay legit).lnk'))
    $s3b.TargetPath = Join-Path $Raiz 'iniciar-steam-auto-legit.bat'
    $s3b.WorkingDirectory = $Raiz
    $s3b.IconLocation = "$env:SystemRoot\System32\shell32.dll,137"
    $s3b.Description = 'GeoGuessr Menu - iniciar Duels com autoplay Quickplay em modo legit'
    $s3b.Save()
    Write-Ok "atalho criado: $(Join-Path $desktop 'GeoGuessr Menu (Autoplay legit).lnk')"

    $s4 = $ws.CreateShortcut((Join-Path $desktop 'GeoGuessr Menu (Extensao).lnk'))
    $s4.TargetPath = Join-Path $Raiz 'extensao.bat'
    $s4.WorkingDirectory = $Raiz
    $s4.IconLocation = "$env:SystemRoot\System32\shell32.dll,220"
    $s4.Description = 'GeoGuessr Menu - abrir pasta da extensao e pagina de extensoes'
    $s4.Save()
    Write-Ok "atalho criado: $(Join-Path $desktop 'GeoGuessr Menu (Extensao).lnk')"
  } catch {
    Write-Aviso "nao foi possivel criar atalhos: $($_.Exception.Message)"
  }
}

# 6b. Aviso de atualizacao (estado local salvo pelo host; sem rede aqui)
try {
  $estadoUpd = Join-Path $Raiz 'data\updates\estado.json'
  if (Test-Path $estadoUpd) {
    $eu = Get-Content $estadoUpd -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($eu.disponivel -and $eu.disponivel.versao) {
      Write-Aviso "atualizacao disponivel: v$([string]$eu.disponivel.versao) (veja o painel/hub local ou github.com/pomoudoro/geoguessr-ggmenu/releases/latest)"
    }
  }
} catch {}

# 7. Modo extensao: abre pasta e pagina de extensoes do navegador
if ($Extensao) {
  $pastaExt = Join-Path $Raiz 'extension\dist'
  try { Start-Process explorer.exe $pastaExt } catch {}
  try { Set-Clipboard -Value $pastaExt } catch {}
  $edge = Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'
  $chrome = Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'
  if (Test-Path $edge) {
    # Edge/Chrome bloqueiam abrir paginas internas (edge://, chrome://) por linha
    # de comando; abre o navegador e orienta digitar a URL na barra de enderecos.
    try { Start-Process $edge | Out-Null } catch {}
    Write-Host ""
    Write-Host "No Edge: digite edge://extensions na barra de enderecos (paginas internas nao abrem por linha de comando),"
    Write-Host "ative 'Modo desenvolvedor' e clique em 'Carregar sem compactacao' apontando para:"
    Write-Host "  $pastaExt"
    Write-Host '  (caminho copiado para a area de transferencia)'
  } elseif (Test-Path $chrome) {
    try { Start-Process $chrome | Out-Null } catch {}
    Write-Host ""
    Write-Host "No Chrome: digite chrome://extensions na barra de enderecos (paginas internas nao abrem por linha de comando),"
    Write-Host "ative 'Modo do desenvolvedor' e clique em 'Carregar sem compactacao' apontando para:"
    Write-Host "  $pastaExt"
    Write-Host '  (caminho copiado para a area de transferencia)'
  } else {
    Write-Host ""
    Write-Host "Abra edge://extensions (ou chrome://extensions), ative o modo desenvolvedor e carregue sem compactacao:"
    Write-Host "  $pastaExt"
    Write-Host '  (caminho copiado para a area de transferencia)'
  }
}

Write-Host ''
if ($falhas.Count -eq 0) {
  Write-Host 'RESULTADO: OK - ambiente pronto' -ForegroundColor Green
  Write-Host ''
  Write-Host 'Steam:      iniciar-steam.bat           (Legit: overlay + HUD + painel + resolvedor; voce joga)'
  Write-Host '            iniciar-steam-autopin.bat  (Auto-pin: marca + GUESS + humanizer)'
  Write-Host '            iniciar-steam-auto.bat     (Autoplay Quickplay solo + emojis)'
  Write-Host '            iniciar-steam-auto-legit.bat (Autoplay solo + modo legit: cede 1 a cada N vitorias)'
  Write-Host '            iniciar-steam-team.bat     (Autoplay Quickplay Team Duels 2v2)'
  Write-Host '            iniciar-steam-nomove.bat   (Auto-pin adaptado a No Move)'
  Write-Host '            iniciar-steam-nmpz.bat     (Auto-pin adaptado a NMPZ)'
  Write-Host 'Navegador:  extensao.bat                (abre extension\dist e a pagina de extensoes)'
  Write-Host 'Ajuda:      iniciar-steam.bat -Help'
  $codigo = 0
} else {
  Write-Host "RESULTADO: FALHAS ($($falhas.Count))" -ForegroundColor Red
  foreach ($f in $falhas) { Write-Host " - $f" -ForegroundColor Red }
  $codigo = 1
}

if (-not $SemPausa -and -not $Verificar) {
  Write-Host ''
  Read-Host 'Pressione Enter para sair' | Out-Null
}
exit $codigo
