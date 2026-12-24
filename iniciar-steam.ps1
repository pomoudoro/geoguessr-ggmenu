param(
  [string]$Jogo = '',
  [int]$Porta = 0,
  [int]$DuracaoMs = 0,
  [switch]$Auto,
  [switch]$AutoPin,
  [switch]$AutoLegit,
  [string]$AutoLegitMode = 'vitorias',
  [int]$AutoLegitCada = 3,
  [switch]$Team,
  [switch]$Daily,
  [switch]$NoMove,
  [switch]$NMPZ,
  [switch]$SomenteOverlay,
  [switch]$DryRun,
  [switch]$Help,
  [Parameter(ValueFromRemainingArguments = $true)][string[]]$Extras = @()
)

$ErrorActionPreference = 'Stop'
$Raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

if ($Help) {
  Write-Host 'Uso: iniciar-steam.ps1 [opcoes]'
  Write-Host '  -Jogo <exe>       caminho do GeoGuessr.exe (default: Steam\steamapps\common\GeoGuessr Duels)'
  Write-Host '  -Porta <n>        porta CDP (default 0 = porta livre aleatoria por execucao)'
  Write-Host '  -DuracaoMs <n>    encerra o host apos N ms (default 0 = ate Ctrl+C)'
  Write-Host '  -Auto             perfil Autoplay solo: auto-pin + humanizer + fila Quickplay solo (probe + requeue) + emojis'
  Write-Host '  -AutoLegit        igual ao -Auto + modo legit: cede 1 partida por ciclo (padrao: a cada 3 vitorias) no Quickplay solo'
  Write-Host '  -AutoLegitMode <m> vitorias|partidas (default vitorias)'
  Write-Host '  -AutoLegitCada <n> tamanho do ciclo do modo legit, 1..20 (default 3)'
  Write-Host '  -AutoPin          perfil Auto-pin: auto-pin + GUESS + humanizer, sem autoplay'
  Write-Host '  -Team             perfil Autoplay Team Duels 2v2: igual ao -Auto com fila Quickplay team (legit nao age no team)'
  Write-Host '  -Daily            perfil Autoplay Daily Challenge gratis: auto-pin + humanizer + Daily do dia; para sozinho ao concluir'
  Write-Host '  -NoMove           adapta para rodadas No Move: desliga only_move e usa humanizer perfil nomove (implica Auto-pin)'
  Write-Host '  -NMPZ             adapta para rodadas NMPZ: desliga only_move e usa humanizer perfil nmpz (implica Auto-pin)'
  Write-Host '  -SomenteOverlay   alias do perfil padrao Legit (compatibilidade; nao arma auto-pin/human)'
  Write-Host '  -DryRun           mostra o plano e o comando do host sem abrir o jogo'
  Write-Host '  -Help             mostra esta ajuda'
  Write-Host '  ...               flags extras sao repassadas ao host (ex.: --probe --autoplay-cooldown-s 10)'
  Write-Host ''
  Write-Host 'Perfis:'
  Write-Host '  padrao (iniciar-steam.bat)          Legit: overlay + HUD + painel + resolvedor keyless + mini-mapa;'
  Write-Host '                                      voce joga normalmente, marca e confirma o palpite (zero automacao).'
  Write-Host '  -AutoPin (iniciar-steam-autopin.bat) Auto-pin: overlay + auto-pin + humanizer; marca o palpite e clica GUESS'
  Write-Host '                                      nas rodadas Move (sem autoplay, sem emojis).'
  Write-Host '  -NoMove (iniciar-steam-nomove.bat)  Auto-pin adaptado a rodadas No Move (only_move off, humanizer nomove).'
  Write-Host '  -NMPZ (iniciar-steam-nmpz.bat)      Auto-pin adaptado a rodadas NMPZ (only_move off, humanizer nmpz).'
  Write-Host '  -Auto (iniciar-steam-auto.bat)      Autoplay solo: Auto-pin + fila Quickplay solo (6/h, cooldown 10 s,'
  Write-Host '                                      para apos 3 derrotas) + emojis CUSTOM; F7 pausa/retoma a fila.'
  Write-Host '  -AutoLegit (iniciar-steam-auto-legit.bat) Autoplay solo + modo legit: cede 1 partida por ciclo'
  Write-Host '                                      (3 vitorias por padrao) com palpites errados a 1500-4500 km; humanizer/mouse/GUESS normais.'
  Write-Host '  -Team (iniciar-steam-team.bat)      Autoplay team: igual ao -Auto com fila Quickplay Team Duels 2v2.'
  Write-Host '  -Daily (iniciar-steam-daily.bat)    Autoplay Daily: joga o Daily Challenge gratuito do dia (5 rodadas) e para ao concluir.'
  Write-Host ''
  Write-Host 'Comando base do host: --port <n> --no-onde; -AutoPin/-Auto somam --auto-pin --auto-submit --human --human-profile auto.'
  Write-Host 'Modos fora do Quickplay (ranked/competitive/battle royale) param o autoplay com motivo em vez de clicar as cegas.'
  Write-Host 'Painel (RShift): presets Legit/Auto-pin/Autoplay solo, Avancado (DIAG/CFG); F7 pausa, F9 kill switch.'
  Write-Host 'Node: usa node\node.exe embutido no pacote; se nao existir, usa node >= 24 do PATH.'
  Write-Host 'Flags avancadas do host: node dist\host\node-cdp\cli.js --help'
  exit 0
}

if ($Porta -lt 0 -or $Porta -gt 65535) {
  Write-Host "[erro] porta invalida: $Porta" -ForegroundColor Red
  exit 1
}
if ($Porta -eq 0) {
  # Porta livre aleatoria por execucao (evita fingerprint da 9222 fixa).
  try {
    $sock = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
    $sock.Start()
    $Porta = ([System.Net.IPEndPoint]$sock.LocalEndpoint).Port
    $sock.Stop()
  } catch {
    $Porta = Get-Random -Minimum 20000 -Maximum 60000
  }
}
if ($AutoLegitCada -lt 1 -or $AutoLegitCada -gt 20) {
  Write-Host "[erro] -AutoLegitCada deve estar entre 1 e 20 (atual: $AutoLegitCada)" -ForegroundColor Red
  exit 1
}
if ($AutoLegitMode -ne 'vitorias' -and $AutoLegitMode -ne 'partidas') {
  Write-Host "[erro] -AutoLegitMode invalido: $AutoLegitMode (use vitorias ou partidas)" -ForegroundColor Red
  exit 1
}
if ($NoMove -and $NMPZ) {
  Write-Host '[erro] use -NoMove ou -NMPZ, nao os dois' -ForegroundColor Red
  exit 1
}

$node = $null
$nodeEmbutido = Join-Path $Raiz 'node\node.exe'
if (Test-Path $nodeEmbutido) {
  $node = $nodeEmbutido
} else {
  $cmdNode = Get-Command node -ErrorAction SilentlyContinue
  if ($cmdNode) { $node = $cmdNode.Source }
}
if (-not $node) {
  Write-Host '[erro] Node.js >= 24 nao encontrado (nem embutido em node\node.exe nem no PATH)' -ForegroundColor Red
  Write-Host '       Extraia o pacote completo da release (inclui node\node.exe) ou instale Node.js 24: https://nodejs.org/' -ForegroundColor Red
  exit 1
}
$nv = (& $node -v 2>$null)
$major = 0
if ("$nv" -match '^v(\d+)\.') { $major = [int]$Matches[1] }
if ($major -lt 24) {
  Write-Host "[erro] Node.js >= 24 obrigatorio (atual: $nv em $node)" -ForegroundColor Red
  exit 1
}

$cli = Join-Path $Raiz 'dist\host\node-cdp\cli.js'
if (-not (Test-Path $cli)) {
  Write-Host "[erro] ausente: $cli (reextraia o pacote ou rode npm run build)" -ForegroundColor Red
  exit 1
}

# Caminho do jogo
$JogoExe = $Jogo
if ([string]::IsNullOrWhiteSpace($JogoExe)) {
  $cands = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Steam\steamapps\common\GeoGuessr Duels\GeoGuessr.exe'),
    (Join-Path $env:ProgramFiles 'Steam\steamapps\common\GeoGuessr Duels\GeoGuessr.exe')
  )
  foreach ($c in $cands) { if (Test-Path $c) { $JogoExe = $c; break } }
  if ([string]::IsNullOrWhiteSpace($JogoExe)) { $JogoExe = $cands[0] }
} elseif (Test-Path $JogoExe -PathType Container) {
  $JogoExe = Join-Path $JogoExe 'GeoGuessr.exe'
}

# Argumentos do host
$perfilAuto = $Auto -or $AutoLegit -or $Team -or $Daily
$modoMovimento = 'auto'
if ($NMPZ) { $modoMovimento = 'nmpz' } elseif ($NoMove) { $modoMovimento = 'nomove' }
$modoAutoplay = if ($Team) { 'team' } elseif ($Daily) { 'daily' } else { 'solo' }
$hostArgs = @($cli, '--port', "$Porta", '--no-onde')
if ($perfilAuto -or $AutoPin -or $NoMove -or $NMPZ) {
  $hostArgs += @('--auto-pin', '--auto-submit', '--human', '--human-profile', $modoMovimento)
  if ($NoMove -or $NMPZ) { $hostArgs += '--no-auto-only-move' }
}
if ($perfilAuto) {
  $hostArgs += @(
    '--probe',
    '--autoplay',
    '--autoplay-mode', $modoAutoplay,
    '--autoplay-requeue',
    '--autoplay-cooldown-s', '10',
    '--autoplay-max-hour', '6',
    '--autoplay-max-loss', '3',
    '--emoji-react',
    '--emoji-mode', 'espelhar',
    '--emoji-cooldown-s', '20'
  )
  if ($AutoLegit) {
    $hostArgs += @('--autoplay-legit', '--autoplay-legit-mode', $AutoLegitMode, '--autoplay-legit-cada', "$AutoLegitCada")
  }
}
if ($DuracaoMs -gt 0) { $hostArgs += @('--duration-ms', "$DuracaoMs") }
if ($Extras.Count -gt 0) { $hostArgs += $Extras }

if (-not $DryRun) {
  if ($perfilAuto) {
    $fila = if ($Team) { 'Quickplay Team Duels 2v2' } else { 'Quickplay solo' }
    Write-Host "Perfil: Autoplay ($fila) - overlay + Auto-pin + humanizer; a fila joga, espera o cooldown e clica Play again."
    Write-Host '  Para em 6 partidas/hora, apos 3 derrotas seguidas ou em tela desconhecida/ranked; F7 pausa/retoma. Emojis CUSTOM ligados.'
    if ($AutoLegit) {
      if ($Team) {
        Write-Host '  Modo legit pedido, mas no Team ele nao age (so Quickplay solo).'
      } else {
        $unidade = if ($AutoLegitMode -eq 'partidas') { 'partidas' } else { 'vitorias' }
        Write-Host "  Modo legit: cede 1 partida a cada $AutoLegitCada $unidade (palpites errados a 1500-4500 km, resto da automacao normal)."
      }
    }
    if ($NoMove -or $NMPZ) {
      Write-Host "  Rodadas ${modoMovimento}: only_move desligado e humanizer no perfil $modoMovimento."
    }
  } elseif ($AutoPin -or $NoMove -or $NMPZ) {
    if ($NoMove -or $NMPZ) {
      Write-Host "Perfil: Auto-pin ($modoMovimento) - overlay + auto-pin: marca o palpite e clica GUESS nas rodadas $modoMovimento."
      Write-Host "  only_move desligado; humanizer no perfil $modoMovimento; sem autoplay/emojis (some -Auto para a fila)."
    } else {
      Write-Host 'Perfil: Auto-pin - overlay + auto-pin: o HUD resolve o pano, marca o palpite e clica GUESS nas rodadas Move.'
      Write-Host '  O humanizer (perfil auto) cuida de timing, offset e mouse; sem autoplay/emojis (use -Auto para a fila solo).'
    }
  } else {
    Write-Host 'Perfil: Legit (padrao) - overlay + HUD + painel + resolvedor keyless + mini-mapa; voce joga normalmente.'
    Write-Host '  Voce marca e confirma o palpite (sem auto-pin, humanizer, autoplay ou emojis). Use -AutoPin, -NoMove, -NMPZ ou -Auto para automacao.'
  }
  Write-Host 'Painel: RShift abre/fecha | F7 pausa/retoma | F3 resolver | F4 HUD | F9 kill switch.'
}

function Test-Cdp([int]$p) {
  try {
    $r = Invoke-WebRequest -Uri "http://127.0.0.1:$p/json/version" -UseBasicParsing -TimeoutSec 2
    return ($r.StatusCode -eq 200)
  } catch {
    return $false
  }
}

$cdpOk = Test-Cdp $Porta

if ($DryRun) {
  Write-Host "[dry-run] raiz: $Raiz"
  Write-Host "[dry-run] node: $nv ($node) | porta CDP: $Porta | CDP ativo agora: $cdpOk"
  Write-Host "[dry-run] jogo: $JogoExe (existe: $(Test-Path $JogoExe))"
  $seed = Get-Random -Minimum 100000 -Maximum 999999999
  if (-not $cdpOk) {
    Write-Host "[dry-run] abriria o jogo com: --remote-debugging-port=$Porta --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --js-flags=--random-seed=$seed (SteamAppId=3478870 SteamGameId=3478870)"
  } else {
    Write-Host '[dry-run] conectaria ao jogo ja aberto com CDP'
  }
  Write-Host ("[dry-run] host: node " + ($hostArgs -join ' '))
  exit 0
}

if (-not $cdpOk) {
  $procs = @(Get-Process GeoGuessr -ErrorAction SilentlyContinue)
  if ($procs.Count -gt 0) {
    Write-Host "[erro] GeoGuessr ja esta aberto sem CDP na porta $Porta." -ForegroundColor Red
    Write-Host '       Feche o jogo e rode este iniciador de novo (ele abre o jogo com --remote-debugging-port).' -ForegroundColor Red
    exit 2
  }
  if (-not (Test-Path $JogoExe)) {
    Write-Host "[erro] GeoGuessr.exe nao encontrado em: $JogoExe" -ForegroundColor Red
    Write-Host '       Informe o caminho: iniciar-steam.bat -Jogo "D:\...\GeoGuessr.exe"' -ForegroundColor Red
    exit 2
  }
  $env:SteamAppId = '3478870'
  $env:SteamGameId = '3478870'
  Write-Host "Abrindo GeoGuessr Duels com CDP na porta $Porta..."
  # Seed V8 aleatorio por execucao: args de debug nao ficam identicos entre sessoes.
  $seed = Get-Random -Minimum 100000 -Maximum 999999999
  Start-Process -FilePath $JogoExe -ArgumentList "--remote-debugging-port=$Porta --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --js-flags=--random-seed=$seed" | Out-Null
  for ($i = 0; $i -lt 90; $i++) {
    Start-Sleep -Milliseconds 500
    if (Test-Cdp $Porta) { $cdpOk = $true; break }
  }
  if (-not $cdpOk) {
    Write-Host "[erro] CDP nao respondeu em http://127.0.0.1:$Porta (aguarde o jogo carregar e tente de novo)" -ForegroundColor Red
    exit 2
  }
  Write-Host 'CDP pronto; iniciando host (Ctrl+C encerra o host; o jogo continua aberto).'
} else {
  $procs = @(Get-Process GeoGuessr -ErrorAction SilentlyContinue)
  if ($procs.Count -eq 0) {
    Write-Host "[aviso] ha um CDP respondendo na porta $Porta, mas nenhum processo GeoGuessr foi encontrado; conectando mesmo assim." -ForegroundColor Yellow
  } else {
    Write-Host "CDP ja ativo na porta $Porta; conectando ao GeoGuessr aberto."
  }
}

& $node @hostArgs
exit $LASTEXITCODE
