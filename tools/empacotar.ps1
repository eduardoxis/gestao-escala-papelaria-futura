param([string]$Destino)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$raizProjeto = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $Destino) { $Destino = Join-Path $raizProjeto '..\..\outputs\gestao-escala-papelaria-futura-completo.zip' }
$arquivoZip = [System.IO.Path]::GetFullPath($Destino)
if (Test-Path -LiteralPath $arquivoZip) { throw 'O arquivo de destino já existe. Escolha outro nome para preservar o pacote anterior.' }
$pastas = @('api','css','data','docs','firebase','img','js','server','tests','tools')
$arquivos = @('.gitignore','.env.example','README.md','INSTALAR.cmd','VERIFICAR.cmd','INICIAR.cmd','index.html','package.json','package-lock.json','vercel.json')
$itens = @($arquivos | ForEach-Object { Get-Item -LiteralPath (Join-Path $raizProjeto $_) })
foreach ($pasta in $pastas) { $itens += Get-ChildItem -LiteralPath (Join-Path $raizProjeto $pasta) -Recurse -File -Force }
$permitidos = @()
foreach ($item in $itens) {
  $relativo = $item.FullName.Substring($raizProjeto.Length + 1).Replace('\','/')
  if ($relativo -match '(^|/)(node_modules|\.git|\.env\.local|\.env)$' -or
      $item.Name -match 'service-account|firebase-adminsdk|\.log$' -or
      ($item.Name.StartsWith('.env') -and $item.Name -ne '.env.example')) { throw "Arquivo privado ou indevido encontrado: $relativo" }
  if ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) { throw "Links externos não são incluídos: $relativo" }
  $permitidos += @{ Item = $item; Caminho = $relativo }
}
[System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($arquivoZip)) | Out-Null
$fluxo = [System.IO.File]::Open($arquivoZip,[System.IO.FileMode]::CreateNew)
$zip = [System.IO.Compression.ZipArchive]::new($fluxo,[System.IO.Compression.ZipArchiveMode]::Create)
try {
  $manifesto = @()
  foreach ($registro in ($permitidos | Sort-Object Caminho)) {
    $entrada = 'gestao-escala-papelaria-futura/' + $registro.Caminho
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$registro.Item.FullName,$entrada,[System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
    $manifesto += @{ caminho = $registro.Caminho; bytes = $registro.Item.Length; sha256 = (Get-FileHash -LiteralPath $registro.Item.FullName -Algorithm SHA256).Hash.ToLowerInvariant() }
  }
  $entradaManifesto = $zip.CreateEntry('gestao-escala-papelaria-futura/MANIFESTO.json')
  $escritor = [System.IO.StreamWriter]::new($entradaManifesto.Open())
  try { $escritor.Write((@{ projeto = 'Gestão Escala Papelaria Futura'; geradoEm = [DateTime]::UtcNow.ToString('o'); arquivos = $manifesto } | ConvertTo-Json -Depth 6)) }
  finally { $escritor.Dispose() }
} finally { $zip.Dispose(); $fluxo.Dispose() }
Write-Output "Pacote criado: $arquivoZip"
Write-Output "Arquivos do projeto: $($permitidos.Count). Credenciais, banco de dados e node_modules não são incluídos."
